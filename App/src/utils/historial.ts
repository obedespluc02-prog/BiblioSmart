/**
 * Utilidades puras para acotar el historial de movimientos (Etapa 16, bloque 15).
 *
 * Un lector acumula reservas canceladas, préstamos devueltos y sanciones
 * cumplidas con los años. «Mi sesión» no debe crecer sin control: separa lo que
 * está en curso de lo cerrado y muestra el historial de pocos en pocos.
 */

/** Separa los movimientos en «en curso» (hay que atenderlos) e «historial» (cerrados). */
export function separarHistorial<T>(
    elementos: T[],
    estaEnCurso: (item: T) => boolean,
): { enCurso: T[]; historial: T[] } {
    const enCurso: T[] = [];
    const historial: T[] = [];
    for (const item of elementos) {
        if (estaEnCurso(item)) enCurso.push(item);
        else historial.push(item);
    }
    return { enCurso, historial };
}

/** Historial de lo más reciente a lo más antiguo, sin mutar la lista original. */
export function historialReciente<T>(elementos: T[], clave: (item: T) => number): T[] {
    return [...elementos].sort((a, b) => clave(b) - clave(a));
}

/** Cuántos elementos quedan visibles tras pulsar «Ver más». */
export function siguienteVisible(visibles: number, total: number, paso: number): number {
    return Math.min(total, visibles + paso);
}

/**
 * Texto del botón para destapar el historial.
 * Devuelve null cuando ya se ve todo (así no se pinta un botón inútil).
 */
export function textoVerMas(visibles: number, total: number, paso: number): string | null {
    const restantes = Math.max(0, total - visibles);
    if (restantes === 0) return null;
    const siguientes = Math.min(restantes, paso);
    return `Ver ${siguientes} más (${restantes} restante${restantes === 1 ? '' : 's'})`;
}
