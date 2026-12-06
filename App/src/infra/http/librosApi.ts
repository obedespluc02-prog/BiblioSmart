import { apiRequest, apiRequestPaginado, jsonBody } from './apiClient';
import type { LibroFormValue } from '../../domain/validaciones';
import type { Editorial } from '../../models/biblioteca';

/**
 * Adaptador REST de libros (entidad hija) — Guía 10.
 *
 * Rutas verificadas contra LibroController:
 *   GET    /libros        -> lista
 *   GET    /libros/{id}   -> detalle
 *   POST   /libros        -> 201 con el registro creado
 *   PUT    /libros/{id}   -> 200 con el registro actualizado
 *   DELETE /libros/{id}   -> 204 sin cuerpo (409 si el libro tiene ejemplares)
 *
 * El backend NO filtra por editorial: no existe ?editorialId=. No se inventa.
 *
 * CONTRATO REAL (no coincide con el modelo móvil, por eso se mapea AQUÍ):
 *   LibroResponse  { idLibro: number, titulo: string, isbn: string,
 *                    categoria: string, autores: string[],
 *                    anioPublicacion: number, editorial: string }
 *   CrearLibroRequest { titulo, isbn (string), categoria,
 *                       anioPublicacion (number), editorial (NOMBRE) }
 *
 * Regla: el dominio y las pantallas nunca ven `idLibro` ni `isbn` texto; reciben
 * el modelo sencillo de abajo. Los `autores` llegan como nombres (solo lectura):
 * la relación Libro–Autor se gestiona en el backend con /api/libros-autores.
 */
export type LibroDto = {
    id: string;              // idLibro (number) -> id (string) del modelo móvil
    titulo: string;
    categoria: string;
    isbn: number;            // isbn (string del backend) -> number
    anioPublicacion: number;
    editorial: string;       // el backend expone el NOMBRE, no el id
    autores: string[];       // nombres de autor(es); [] si no tiene
    foto: string | null;     // nombre del archivo de portada; null si no tiene
    version: number;         // bloqueo optimista: se reenvía en el PUT
    /** Copias DISPONIBLE que tiene el libro (0 = no se puede prestar ahora). */
    ejemplaresDisponibles: number;
};

export type LibroPayload = {
    titulo: string;
    categoria: string;
    isbn: number;
    anioPublicacion: number;
    editorial: string;       // nombre de una editorial ya existente
};

type LibroApiResponse = {
    idLibro: number;
    titulo: string;
    isbn: string | null;
    categoria: string;
    autores: string[];
    anioPublicacion: number | null;
    editorial: string;
    foto: string | null;
    version: number | null;
    ejemplaresDisponibles: number | null;
};

/** Mapeo único DTO del servidor -> modelo de la app. */
function aLibroDto(dto: LibroApiResponse): LibroDto {
    return {
        id: String(dto.idLibro),
        titulo: dto.titulo,
        categoria: dto.categoria,
        // El backend guarda el ISBN como texto; el móvil lo maneja como número.
        isbn: Number(dto.isbn ?? 0),
        anioPublicacion: Number(dto.anioPublicacion ?? 0),
        editorial: dto.editorial,
        autores: dto.autores ?? [],
        foto: dto.foto ?? null,
        version: Number(dto.version ?? 0),
        ejemplaresDisponibles: Number(dto.ejemplaresDisponibles ?? 0),
    };
}

/** Mapeo único modelo de la app -> cuerpo JSON del backend. */
function aPayloadApi(payload: LibroPayload, version?: number) {
    return {
        titulo: payload.titulo,
        isbn: String(payload.isbn),
        categoria: payload.categoria,
        anioPublicacion: payload.anioPublicacion,
        editorial: payload.editorial,
        ...(version === undefined ? {} : { version }),
    };
}

/**
 * Traduce el DTO remoto al formulario controlado.
 * La editorial viaja por NOMBRE: se busca su id en la lista remota. Si ya no
 * existe (renombrada o eliminada en el servidor), devuelve `id_editorial: null`
 * para que el usuario elija otra en el formulario.
 */
export function aFormulario(libro: LibroDto, editoriales: readonly Editorial[]): LibroFormValue {
    const editorial = editoriales.find(e => e.nombre === libro.editorial);
    return {
        id_editorial: editorial ? editorial.id : null,
        titulo: libro.titulo,
        categoria: libro.categoria,
        isbn: String(libro.isbn),
        anioPublicacion: String(libro.anioPublicacion),
    };
}

/**
 * Traduce el formulario al cuerpo del backend.
 * Devuelve null si no hay editorial elegida o si su id ya no está en la lista:
 * así NUNCA se envía un nombre inventado (el backend crearía la editorial).
 */
export function aPayload(valor: LibroFormValue, editoriales: readonly Editorial[]): LibroPayload | null {
    if (valor.id_editorial === null) return null;
    const editorial = editoriales.find(e => e.id === valor.id_editorial);
    if (!editorial) return null;
    return {
        titulo: valor.titulo,
        categoria: valor.categoria,
        isbn: Number(valor.isbn),
        anioPublicacion: Number(valor.anioPublicacion),
        editorial: editorial.nombre,
    };
}

export const librosApi = {
    listar: (soloDisponibles = false) =>
        apiRequest<LibroApiResponse[]>(
            `/libros${soloDisponibles ? '?soloDisponibles=true' : ''}`,
        ).then(lista => lista.map(aLibroDto)),

    /** Bloque 12: una página real del servidor (X-Total-Count). */
    listarPagina: (page: number, size: number, soloDisponibles = false) =>
        apiRequestPaginado<LibroApiResponse>(
            `/libros${soloDisponibles ? '?soloDisponibles=true' : ''}`,
            page,
            size,
        ).then(pagina => ({ ...pagina, datos: pagina.datos.map(aLibroDto) })),

    /** Bloque 12: búsqueda en el servidor (título, autor, categoría, editorial o ISBN). */
    buscarPagina: (texto: string, page: number, size: number, soloDisponibles = false) =>
        apiRequestPaginado<LibroApiResponse>(
            `/libros/buscar?texto=${encodeURIComponent(texto)}`
            + (soloDisponibles ? '&soloDisponibles=true' : ''),
            page,
            size,
        ).then(pagina => ({ ...pagina, datos: pagina.datos.map(aLibroDto) })),

    obtener: (id: number) =>
        apiRequest<LibroApiResponse>(`/libros/${id}`).then(aLibroDto),

    crear: (payload: LibroPayload) =>
        apiRequest<LibroApiResponse>('/libros', {
            method: 'POST',
            ...jsonBody(aPayloadApi(payload)),
        }).then(aLibroDto),

    editar: (id: number, payload: LibroPayload, version: number) =>
        apiRequest<LibroApiResponse>(`/libros/${id}`, {
            method: 'PUT',
            ...jsonBody(aPayloadApi(payload, version)),
        }).then(aLibroDto),

    eliminar: (id: number) => apiRequest<void>(`/libros/${id}`, { method: 'DELETE' }),
};
