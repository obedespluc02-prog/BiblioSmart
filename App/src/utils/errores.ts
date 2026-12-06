/**
 * Utilidades de error compartidas (bloque 11).
 *
 * El conflicto de versión llega como `ApiError` con status 409 desde
 * `infra/http/apiClient`. Aquí se comprueba de forma estructural para que la
 * función sea pura y se pueda probar con Node sin importar la capa HTTP.
 */

type ConEstado = { status?: unknown };

/** true si el error representa un 409 (bloqueo optimista u otro conflicto). */
export function esConflictoDeVersion(error: unknown): boolean {
    if (typeof error !== 'object' || error === null) return false;
    return (error as ConEstado).status === 409;
}

/** Mensaje legible de un error desconocido. */
export function mensajeDeError(error: unknown): string {
    return error instanceof Error && error.message ? error.message : 'Error inesperado';
}
