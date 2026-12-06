import { describe, expect, it } from 'vitest';
import {
    historialReciente,
    separarHistorial,
    siguienteVisible,
    textoVerMas,
} from '../src/utils/historial';

/** Bloque 15: el historial se acota con funciones puras, sin tocar la pantalla. */
describe('historial', () => {
    it('separa lo que está en curso de lo cerrado sin perder el orden', () => {
        const movimientos = [
            { id: 1, estado: 'ACTIVA' },
            { id: 2, estado: 'CANCELADA' },
            { id: 3, estado: 'PRIORIZADA' },
            { id: 4, estado: 'VENCIDA' },
        ];
        const { enCurso, historial } = separarHistorial(
            movimientos,
            movimiento => movimiento.estado === 'ACTIVA' || movimiento.estado === 'PRIORIZADA',
        );

        expect(enCurso.map(item => item.id)).toEqual([1, 3]);
        expect(historial.map(item => item.id)).toEqual([2, 4]);
        expect(movimientos).toHaveLength(4);
    });

    it('deja vacío el historial cuando todo está en curso', () => {
        const { enCurso, historial } = separarHistorial([{ id: 9 }], () => true);
        expect(enCurso).toHaveLength(1);
        expect(historial).toEqual([]);
    });

    it('ordena el historial de lo más reciente a lo más antiguo sin mutar la lista', () => {
        const original = [{ id: 3 }, { id: 1 }, { id: 7 }];
        const ordenado = historialReciente(original, item => item.id);

        expect(ordenado.map(item => item.id)).toEqual([7, 3, 1]);
        expect(original.map(item => item.id)).toEqual([3, 1, 7]);
    });

    it('destapa el historial de pocos en pocos y nunca pasa del total', () => {
        expect(siguienteVisible(5, 14, 5)).toBe(10);
        expect(siguienteVisible(10, 14, 5)).toBe(14);
        expect(siguienteVisible(14, 14, 5)).toBe(14);
        expect(siguienteVisible(0, 3, 5)).toBe(3);
    });

    it('describe el botón y desaparece cuando ya se ve todo', () => {
        expect(textoVerMas(5, 14, 5)).toBe('Ver 5 más (9 restantes)');
        expect(textoVerMas(13, 14, 5)).toBe('Ver 1 más (1 restante)');
        expect(textoVerMas(14, 14, 5)).toBeNull();
        expect(textoVerMas(0, 3, 5)).toBe('Ver 3 más (3 restantes)');
    });
});
