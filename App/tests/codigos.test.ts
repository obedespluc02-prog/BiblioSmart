import { describe, expect, it } from 'vitest';
import {
    PREFIJO_EJEMPLAR,
    PREFIJO_LECTOR,
    conPrefijo,
    siguienteNumero,
    sinPrefijo,
} from '../src/utils/codigos';

/**
 * Etapa 16: el prefijo de las etiquetas lo pone la app (EJ-, LEC-).
 * Pruebas puras, sin React Native ni red.
 */

describe('Códigos con prefijo fijo', () => {
    it('quita el prefijo si ya viene escrito', () => {
        expect(sinPrefijo('EJ-007', PREFIJO_EJEMPLAR)).toBe('007');
        expect(sinPrefijo('lec-001', PREFIJO_LECTOR)).toBe('001');
    });

    it('deja intacta la parte variable', () => {
        expect(sinPrefijo(' 007 ', PREFIJO_EJEMPLAR)).toBe('007');
    });

    it('compone el código con el prefijo una sola vez', () => {
        expect(conPrefijo('007', PREFIJO_EJEMPLAR)).toBe('EJ-007');
        expect(conPrefijo('EJ-007', PREFIJO_EJEMPLAR)).toBe('EJ-007');
    });

    it('quita espacios internos al componer', () => {
        expect(conPrefijo('0 07', PREFIJO_EJEMPLAR)).toBe('EJ-007');
    });

    it('devuelve vacío si no hay parte variable', () => {
        expect(conPrefijo('', PREFIJO_EJEMPLAR)).toBe('');
        expect(conPrefijo('EJ-', PREFIJO_EJEMPLAR)).toBe('');
    });

    it('sugiere el siguiente número libre', () => {
        expect(siguienteNumero(['EJ-001', 'EJ-002', 'EJ-005'], PREFIJO_EJEMPLAR)).toBe('006');
    });

    it('ignora códigos que no siguen el patrón', () => {
        expect(siguienteNumero(['DEMO-001', 'EJ-003'], PREFIJO_EJEMPLAR)).toBe('004');
    });

    it('empieza en 001 cuando aún no hay códigos', () => {
        expect(siguienteNumero([], PREFIJO_LECTOR)).toBe('001');
    });

    it('rellena con ceros a la izquierda hasta 3 dígitos', () => {
        expect(siguienteNumero(['LEC-009'], PREFIJO_LECTOR)).toBe('010');
        expect(siguienteNumero(['LEC-099'], PREFIJO_LECTOR)).toBe('100');
    });
});
