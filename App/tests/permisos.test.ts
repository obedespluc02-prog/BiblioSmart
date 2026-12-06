import { describe, expect, it } from 'vitest';
import { esAdministrador, puedeEscribir, type PerfilDto } from '../src/infra/http/sesionApi';

/**
 * Prueba de la regla de rol que usa la interfaz.
 *
 * IMPORTANTE: esto NO es la autorización. El backend aplica la matriz real y
 * responde 403 a un lector que intente escribir. Esta función solo decide qué
 * botones se muestran, para no ofrecer acciones condenadas al rechazo.
 */
function perfilConRol(rol: string): PerfilDto {
    return {
        idUsuario: 10,
        username: 'usuario.prueba',
        nombreCompleto: 'Usuario de Prueba',
        idRol: 1,
        rol,
        estado: 'ACTIVO',
        idLector: null,
        nroLector: null,
    };
}

describe('puedeEscribir (rol de la interfaz)', () => {
    it('permite escribir al bibliotecario', () => {
        expect(puedeEscribir(perfilConRol('BIBLIOTECARIO'))).toBe(true);
    });

    it('permite escribir al administrador', () => {
        expect(puedeEscribir(perfilConRol('ADMINISTRADOR'))).toBe(true);
    });

    it('no permite escribir al lector', () => {
        expect(puedeEscribir(perfilConRol('LECTOR'))).toBe(false);
    });

    it('trata como consulta un rol desconocido', () => {
        expect(puedeEscribir(perfilConRol('INVITADO'))).toBe(false);
    });

    it('es sensible a mayúsculas: no acepta "lector" en minúsculas', () => {
        expect(puedeEscribir(perfilConRol('lector'))).toBe(false);
    });

    it('sin perfil (token sin verificar o red caída) no permite escribir', () => {
        expect(puedeEscribir(null)).toBe(false);
    });
});

describe('esAdministrador (módulos de configuración)', () => {
    it('solo el ADMINISTRADOR entra a roles y administración', () => {
        expect(esAdministrador(perfilConRol('ADMINISTRADOR'))).toBe(true);
    });

    it('el bibliotecario no administra el sistema', () => {
        expect(esAdministrador(perfilConRol('BIBLIOTECARIO'))).toBe(false);
    });

    it('el lector no administra el sistema', () => {
        expect(esAdministrador(perfilConRol('LECTOR'))).toBe(false);
    });

    it('sin perfil no hay administración', () => {
        expect(esAdministrador(null)).toBe(false);
    });
});
