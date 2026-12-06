import { apiRequest } from './apiClient';

/**
 * Adaptador REST de la sesión actual.
 *
 *   GET /api/auth/me -> UsuarioActualResponse
 *
 * Es la fuente de la verdad sobre QUÉ puede hacer el usuario: el rol viaja en el
 * token y el backend lo devuelve aquí. La app NO decide permisos por su cuenta;
 * solo usa este dato para mostrar u ocultar acciones. El 403 real lo pone Spring.
 */
export type PerfilDto = {
    idUsuario: number;
    username: string;
    nombreCompleto: string;
    idRol: number;
    rol: string;
    estado: string;
    /** null cuando el usuario no tiene ficha de lector (por ejemplo, un bibliotecario). */
    idLector: number | null;
    nroLector: string | null;
};

/** Roles que el backend reconoce hoy. Se comparan con el campo `rol` (sin el prefijo ROLE_). */
export const ROLES_ESCRITURA = ['BIBLIOTECARIO', 'ADMINISTRADOR'] as const;

export function puedeEscribir(perfil: PerfilDto | null): boolean {
    if (!perfil) return false;
    return (ROLES_ESCRITURA as readonly string[]).includes(perfil.rol);
}

/**
 * Solo el ADMINISTRADOR administra el sistema (roles). El bibliotecario sí
 * necesita leer los roles para elegirlos al crear un usuario, pero no tiene
 * un módulo de roles en el menú.
 */
export function esAdministrador(perfil: PerfilDto | null): boolean {
    return perfil?.rol === 'ADMINISTRADOR';
}

export const sesionApi = {
    perfil: () => apiRequest<PerfilDto>('/auth/me'),
};
