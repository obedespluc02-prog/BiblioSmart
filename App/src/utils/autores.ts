/**
 * Diferencia entre los autores que un libro tenía y los que el usuario marcó.
 * Es lógica pura (sin React Native ni red) para poder probarla con Vitest y para
 * no repetir la comparación en las pantallas de alta y edición.
 */
export type CambiosAutores = {
    agregar: number[];
    quitar: number[];
};

export function calcularCambiosAutores(
    originales: readonly number[],
    seleccionados: readonly number[],
): CambiosAutores {
    const antes = new Set(originales);
    const despues = new Set(seleccionados);
    return {
        agregar: [...despues].filter(id => !antes.has(id)),
        quitar: [...antes].filter(id => !despues.has(id)),
    };
}
