/**
 * Utilidades puras de paginación (bloque 12).
 *
 * El servidor recorta la lista y publica el total en X-Total-Count. Con esos
 * dos números se decide si queda algo por pedir y qué texto mostrar.
 */

/** true si todavía quedan registros por pedir al servidor. */
export function hayMas(cargados: number, total: number): boolean {
    return cargados < total;
}

/** Texto de progreso; vacío cuando no hay registros. */
export function textoProgreso(cargados: number, total: number): string {
    if (total <= 0) return '';
    return `Mostrando ${cargados} de ${total}`;
}

/** Cuántos registros pide el botón «Cargar más» (nunca más de los que quedan). */
export function siguientes(cargados: number, total: number, tamano: number): number {
    const quedan = Math.max(0, total - cargados);
    return Math.min(tamano, quedan);
}
