import { apiRequest, apiRequestPaginado, jsonBody } from './apiClient';

/**
 * Adaptador REST de usuarios (quien inicia sesión).
 *
 *   GET    /api/usuarios            -> lista
 *   GET    /api/usuarios/{id}       -> detalle
 *   GET    /api/usuarios/rol/{id}   -> usuarios de un rol
 *   POST   /api/usuarios            -> 201 con el usuario creado
 *   PUT    /api/usuarios/{id}       -> 200 (password opcional: vacío = no cambia)
 *   DELETE /api/usuarios/{id}       -> 204 (409 si tiene ficha de lector)
 *
 * La contraseña viaja en texto plano SOLO en esta petición y siempre por HTTPS en
 * producción: el backend la cifra con BCrypt antes de guardarla. La app nunca la
 * lee de vuelta (UsuarioResponse no incluye ni hash ni contraseña).
 */
export type UsuarioDto = {
    id: number;
    idRol: number;
    nombreRol: string;
    nombreCompleto: string;
    username: string;
    estado: string;
    /** Versión actual: la app la reenvía en el PUT (bloqueo optimista). */
    version: number;
};

/** En el alta `password` es obligatoria; en la edición, vacía significa "no cambiar". */
export type UsuarioPayload = {
    idRol: number;
    nombreCompleto: string;
    estado: string;
    username?: string;
    password?: string;
    /** Solo en la edición: versión leída antes de abrir el formulario. */
    version?: number;
};

export const ESTADOS_USUARIO = ['ACTIVO', 'INACTIVO'] as const;
export type EstadoUsuario = (typeof ESTADOS_USUARIO)[number];

export const usuariosApi = {
    listar: () => apiRequest<UsuarioDto[]>('/usuarios'),

    /** Bloque 12: página real con total del servidor. */
    listarPagina: (page: number, size: number) =>
        apiRequestPaginado<UsuarioDto>('/usuarios', page, size),

    /** Bloque 13: el usuario del token cambia su propia contraseña. */
    cambiarPassword: (passwordActual: string, passwordNueva: string) =>
        apiRequest<void>('/usuarios/mio/password', {
            method: 'PUT',
            ...jsonBody({ passwordActual, passwordNueva }),
        }),

    obtener: (id: number) => apiRequest<UsuarioDto>(`/usuarios/${id}`),

    porRol: (idRol: number) => apiRequest<UsuarioDto[]>(`/usuarios/rol/${idRol}`),

    crear: (payload: UsuarioPayload) =>
        apiRequest<UsuarioDto>('/usuarios', { method: 'POST', ...jsonBody(payload) }),

    editar: (id: number, payload: UsuarioPayload) =>
        apiRequest<UsuarioDto>(`/usuarios/${id}`, { method: 'PUT', ...jsonBody(payload) }),

    eliminar: (id: number) => apiRequest<void>(`/usuarios/${id}`, { method: 'DELETE' }),
};
