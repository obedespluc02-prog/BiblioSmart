import { apiRequest, apiRequestPaginado, jsonBody } from './apiClient';

/**
 * Adaptador REST de autores (catálogo).
 *
 *   GET    /api/autores       -> 200 lista
 *   GET    /api/autores/{id}  -> 200 detalle
 *   POST   /api/autores       -> 201 con el autor creado
 *   PUT    /api/autores/{id}  -> 200 con el autor actualizado
 *   DELETE /api/autores/{id}  -> 204 sin cuerpo
 *
 * Reglas del backend que la app solo muestra, nunca replica:
 * - el nombre NO es único: dos autores pueden llamarse igual (el id los distingue);
 * - un autor con libros asociados devuelve 409 con `mensaje` explicativo.
 */
export type AutorDto = {
    id: number;
    nombre: string;
};

export type AutorPayload = {
    nombre: string;
};

export const autoresApi = {
    listar: () => apiRequest<AutorDto[]>('/autores'),

    /** Bloque 12: página real con total del servidor. */
    listarPagina: (page: number, size: number) =>
        apiRequestPaginado<AutorDto>('/autores', page, size),

    obtener: (id: number) => apiRequest<AutorDto>(`/autores/${id}`),

    crear: (payload: AutorPayload) =>
        apiRequest<AutorDto>('/autores', { method: 'POST', ...jsonBody(payload) }),

    editar: (id: number, payload: AutorPayload) =>
        apiRequest<AutorDto>(`/autores/${id}`, { method: 'PUT', ...jsonBody(payload) }),

    eliminar: (id: number) => apiRequest<void>(`/autores/${id}`, { method: 'DELETE' }),
};
