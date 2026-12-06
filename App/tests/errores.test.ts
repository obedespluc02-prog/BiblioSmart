import { describe, expect, it } from 'vitest';
import { esConflictoDeVersion, mensajeDeError } from '../src/utils/errores';

/**
 * Bloque 11: el conflicto de versión (409) debe reconocerse de forma pura,
 * sin importar React Native ni la capa HTTP.
 */
describe('errores', () => {
    it('reconoce un conflicto por status 409', () => {
        expect(esConflictoDeVersion({ status: 409 })).toBe(true);
        expect(esConflictoDeVersion(new Error('x'))).toBe(false);
        expect(esConflictoDeVersion({ status: 400 })).toBe(false);
        expect(esConflictoDeVersion(null)).toBe(false);
        expect(esConflictoDeVersion(undefined)).toBe(false);
        expect(esConflictoDeVersion('409')).toBe(false);
    });

    it('extrae el mensaje de un Error y usa un texto por defecto', () => {
        expect(mensajeDeError(new Error('Otra persona modificó este registro'))).toBe(
            'Otra persona modificó este registro',
        );
        expect(mensajeDeError(null)).toBe('Error inesperado');
        expect(mensajeDeError({})).toBe('Error inesperado');
    });
});
