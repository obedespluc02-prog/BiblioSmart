import { describe, expect, it } from 'vitest';
import { hayMas, siguientes, textoProgreso } from '../src/utils/paginacion';

/** Bloque 12: la paginación se decide con números, sin tocar la red. */
describe('paginacion', () => {
    it('sabe si quedan registros por pedir', () => {
        expect(hayMas(50, 120)).toBe(true);
        expect(hayMas(120, 120)).toBe(false);
        expect(hayMas(0, 0)).toBe(false);
        expect(hayMas(150, 120)).toBe(false);
    });

    it('describe el progreso y no inventa texto sin registros', () => {
        expect(textoProgreso(50, 120)).toBe('Mostrando 50 de 120');
        expect(textoProgreso(0, 0)).toBe('');
        expect(textoProgreso(3, 3)).toBe('Mostrando 3 de 3');
    });

    it('calcula cuántos pide el botón Cargar más', () => {
        expect(siguientes(50, 120, 50)).toBe(50);
        expect(siguientes(100, 120, 50)).toBe(20);
        expect(siguientes(120, 120, 50)).toBe(0);
        expect(siguientes(10, 5, 50)).toBe(0);
    });
});
