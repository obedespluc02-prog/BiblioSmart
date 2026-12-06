import { apiRequest, apiRequestPaginado, jsonBody } from './apiClient';

/**
 * Adaptador REST de ejemplares (los volúmenes físicos de cada libro).
 *
 *   GET   /api/ejemplares                       -> lista completa
 *   GET   /api/ejemplares/{id}                  -> detalle
 *   GET   /api/ejemplares/libro/{idLibro}       -> ejemplares de un libro
 *   POST  /api/ejemplares                       -> 201 { codigo, idLibro }
 *   PUT   /api/ejemplares/{id}                  -> 200 (solo cambia el código)
 *   PATCH /api/ejemplares/{id}/estado           -> 200 { estado }
 *   DELETE /api/ejemplares/{id}                 -> 204 (409 si tiene préstamos)
 *
 * El estado lo controla el backend: aquí solo se pide el cambio y se muestra lo
 * que responde. Un ejemplar con préstamo activo devuelve 409 con `mensaje`.
 */
export const ESTADOS_EJEMPLAR = [
    'DISPONIBLE',
    'PRESTADO',
    'RESERVADO',
    'REPARACION',
    'PERDIDO',
    'BAJA',
] as const;

export type EstadoEjemplar = (typeof ESTADOS_EJEMPLAR)[number];

export type EjemplarDto = {
    id: number;
    codigo: string;
    estado: EstadoEjemplar;
    idLibro: number;
    tituloLibro: string;
};

export type DisponibilidadDto = {
    idLibro: number;
    titulo: string;
    totalEjemplares: number;
    ejemplaresDisponibles: number;
    disponible: boolean;
};

/** Filtros que resuelve el servidor antes de paginar. */
export type FiltrosEjemplar = {
    estado?: EstadoEjemplar | '';
    idLibro?: number;
    /** Código de ejemplar o título del libro. */
    texto?: string;
};

function consultaEjemplares(filtros: FiltrosEjemplar): string {
    const partes: string[] = [];
    if (filtros.estado) partes.push(`estado=${encodeURIComponent(filtros.estado)}`);
    if (filtros.idLibro !== undefined) partes.push(`idLibro=${filtros.idLibro}`);
    if (filtros.texto?.trim()) partes.push(`texto=${encodeURIComponent(filtros.texto.trim())}`);
    return partes.length > 0 ? `?${partes.join('&')}` : '';
}

export const ejemplaresApi = {
    listar: () => apiRequest<EjemplarDto[]>('/ejemplares'),

    /** Bloque 12: página real con total del servidor. */
    listarPagina: (page: number, size: number, filtros: FiltrosEjemplar = {}) =>
        apiRequestPaginado<EjemplarDto>(
            `/ejemplares${consultaEjemplares(filtros)}`, page, size),

    listarPorLibro: (idLibro: number) =>
        apiRequest<EjemplarDto[]>(`/ejemplares/libro/${idLibro}`),

    obtener: (id: number) => apiRequest<EjemplarDto>(`/ejemplares/${id}`),

    crear: (codigo: string, idLibro: number) =>
        apiRequest<EjemplarDto>('/ejemplares', {
            method: 'POST',
            ...jsonBody({ codigo, idLibro }),
        }),

    /** PUT /ejemplares/{id}: el backend solo cambia el código (la etiqueta). */
    editarCodigo: (id: number, codigo: string) =>
        apiRequest<EjemplarDto>(`/ejemplares/${id}`, {
            method: 'PUT',
            ...jsonBody({ codigo }),
        }),

    cambiarEstado: (id: number, estado: EstadoEjemplar) =>
        apiRequest<EjemplarDto>(`/ejemplares/${id}/estado`, {
            method: 'PATCH',
            ...jsonBody({ estado }),
        }),

    eliminar: (id: number) => apiRequest<void>(`/ejemplares/${id}`, { method: 'DELETE' }),

    disponibilidad: (idLibro: number) =>
        apiRequest<DisponibilidadDto>(`/ejemplares/disponibilidad/libro/${idLibro}`),
};
