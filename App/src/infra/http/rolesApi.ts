import { apiRequest, apiRequestPaginado, jsonBody } from './apiClient';

/**
 * Adaptador REST de roles.
 *
 *   GET    /api/roles      -> lista (LECTOR, BIBLIOTECARIO, ADMINISTRADOR)
 *   GET    /api/roles/{id} -> detalle
 *   POST   /api/roles      -> 201 con el rol creado
 *   PUT    /api/roles/{id} -> 200 con el rol actualizado
 *   DELETE /api/roles/{id} -> 204 (409 si tiene usuarios asignados)
 *
 * Los tres roles base vienen de la migración V2 y son configuración del
 * sistema; la app los lee para el desplegable del alta de usuarios. El CRUD
 * existe en el backend y solo lo usa el ADMINISTRADOR.
 */
export type RolDto = {
    id: number;
    nombreRol: string;
    descripcion: string | null;
};

export type RolPayload = {
    nombreRol: string;
    descripcion: string;
};

export const rolesApi = {
    listar: () => apiRequest<RolDto[]>('/roles'),

    /** Bloque 12: página real con total del servidor. */
    listarPagina: (page: number, size: number) =>
        apiRequestPaginado<RolDto>('/roles', page, size),

    obtener: (id: number) => apiRequest<RolDto>(`/roles/${id}`),

    crear: (payload: RolPayload) =>
        apiRequest<RolDto>('/roles', { method: 'POST', ...jsonBody(payload) }),

    editar: (id: number, payload: RolPayload) =>
        apiRequest<RolDto>(`/roles/${id}`, { method: 'PUT', ...jsonBody(payload) }),

    eliminar: (id: number) => apiRequest<void>(`/roles/${id}`, { method: 'DELETE' }),
};
