import { apiRequest, apiRequestPaginado, jsonBody } from './apiClient';

/**
 * Adaptador REST de lectores (la ficha de biblioteca de un usuario).
 *
 *   GET    /api/lectores       -> lista
 *   GET    /api/lectores/{id}  -> detalle
 *   POST   /api/lectores       -> 201 con la ficha creada
 *   PUT    /api/lectores/{id}  -> 200 con la ficha actualizada
 *   DELETE /api/lectores/{id}  -> 204 (409 si tiene préstamos, reservas o sanciones)
 *
 * El usuario y la ficha son cosas distintas a propósito: sin ficha no se puede
 * pedir prestado, y un bibliotecario puede existir sin ella. `idUsuario` es único
 * en la tabla lector: un usuario tiene como máximo una ficha.
 */
export type LectorDto = {
    id: number;
    idUsuario: number | null;
    username: string | null;
    nombreCompleto: string | null;
    nroLector: string;
    datosContacto: string;
    fechaRegistro: string;
};

export type LectorPayload = {
    nroLector: string;
    datosContacto: string;
};

export const lectoresApi = {
    listar: () => apiRequest<LectorDto[]>('/lectores'),

    /** Bloque 12: página real con total del servidor. */
    listarPagina: (page: number, size: number) =>
        apiRequestPaginado<LectorDto>('/lectores', page, size),

    /** Bloque 13: ficha del usuario del token (no se envía el id). */
    mio: () => apiRequest<LectorDto>('/lectores/mio'),

    /** Bloque 13: el lector cambia su propio contacto. */
    actualizarContacto: (datosContacto: string) =>
        apiRequest<LectorDto>('/lectores/mio', {
            method: 'PUT',
            ...jsonBody({ datosContacto }),
        }),

    obtener: (id: number) => apiRequest<LectorDto>(`/lectores/${id}`),

    crear: (idUsuario: number, payload: LectorPayload) =>
        apiRequest<LectorDto>('/lectores', {
            method: 'POST',
            ...jsonBody({ idUsuario, ...payload }),
        }),

    editar: (id: number, payload: LectorPayload) =>
        apiRequest<LectorDto>(`/lectores/${id}`, { method: 'PUT', ...jsonBody(payload) }),

    eliminar: (id: number) => apiRequest<void>(`/lectores/${id}`, { method: 'DELETE' }),
};
