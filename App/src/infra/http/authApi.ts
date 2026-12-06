import { apiRequest, jsonBody } from './apiClient';

/**
 * Guía 11: adaptador REST del login.
 * El backend espera { username, password } y responde { accessToken, expiresIn }.
 */
export type RespuestaLogin = {
    accessToken: string;
    expiresIn: number;
};

export function iniciarSesion(usuario: string, contrasena: string): Promise<RespuestaLogin> {
    return apiRequest<RespuestaLogin>('/auth/login', {
        method: 'POST',
        ...jsonBody({ username: usuario.trim(), password: contrasena }),
    });
}
