import { describe, expect, it } from 'vitest';
import { calcularCambiosAutores } from '../src/utils/autores';

/**
 * Etapa 16: el selector de autores del libro compara lo que el libro tenía con
 * lo que el usuario marcó. Prueba pura, sin React Native ni red.
 */

describe('Cambios de autores de un libro', () => {
    it('no propone cambios si la selección es la misma', () => {
        expect(calcularCambiosAutores([1, 2], [1, 2])).toEqual({ agregar: [], quitar: [] });
    });

    it('detecta los autores nuevos', () => {
        expect(calcularCambiosAutores([1], [1, 3, 4])).toEqual({ agregar: [3, 4], quitar: [] });
    });

    it('detecta los autores quitados', () => {
        expect(calcularCambiosAutores([1, 2, 3], [2])).toEqual({ agregar: [], quitar: [1, 3] });
    });

    it('combina altas y bajas en la misma operación', () => {
        expect(calcularCambiosAutores([1, 2], [2, 5])).toEqual({ agregar: [5], quitar: [1] });
    });

    it('ignora duplicados en la selección', () => {
        expect(calcularCambiosAutores([1], [1, 1])).toEqual({ agregar: [], quitar: [] });
    });

    it('funciona con un libro sin autores y una selección vacía', () => {
        expect(calcularCambiosAutores([], [])).toEqual({ agregar: [], quitar: [] });
    });
});
