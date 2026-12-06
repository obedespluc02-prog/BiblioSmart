import { apiRequest, jsonBody } from './apiClient';

/**
 * Adaptador REST de la relación Libro–Autor.
 *
 *   GET    /api/libros-autores       -> 200 lista de relaciones
 *   GET    /api/libros-autores/{id}  -> 200 detalle
 *   POST   /api/libros-autores       -> 201 { idLibro, idAutor }
 *   DELETE /api/libros-autores/{id}  -> 204 sin cuerpo
 *
 * La app usa el `id` de la relación para quitarla y el `idAutor` para marcarla
 * en el selector. El backend rechaza con 409 si el autor ya está asignado.
 */
export type LibroAutorDto = {
    id: number;
    idLibro: number;
    tituloLibro: string;
    idAutor: number;
    nombreAutor: string;
};

export const librosAutoresApi = {
    listar: () => apiRequest<LibroAutorDto[]>('/libros-autores'),

    crear: (idLibro: number, idAutor: number) =>
        apiRequest<LibroAutorDto>('/libros-autores', {
            method: 'POST',
            ...jsonBody({ idLibro, idAutor }),
        }),

    eliminar: (id: number) =>
        apiRequest<void>(`/libros-autores/${id}`, { method: 'DELETE' }),
};
