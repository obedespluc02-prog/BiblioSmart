/**
 * Códigos con prefijo fijo (etiquetas de la biblioteca).
 *
 * El prefijo lo pone la app, no el usuario: así el bibliotecario no puede
 * escribirlo mal ni olvidarlo. La parte variable se teclea en un campo aparte y
 * se compone con `conPrefijo` justo antes de enviarla al backend.
 */

export const PREFIJO_EJEMPLAR = 'EJ-';
export const PREFIJO_LECTOR = 'LEC-';

/** Quita el prefijo si ya viene (sin distinguir mayúsculas) y recorta espacios. */
export function sinPrefijo(valor: string, prefijo: string): string {
    const limpio = valor.trim().toUpperCase();
    return limpio.startsWith(prefijo) ? limpio.slice(prefijo.length) : limpio;
}

/** Compone el código con el prefijo exacto una sola vez. Vacío si no hay parte variable. */
export function conPrefijo(valor: string, prefijo: string): string {
    const resto = sinPrefijo(valor, prefijo).replace(/\s+/g, '');
    return resto ? `${prefijo}${resto}` : '';
}

/**
 * Siguiente número libre para un prefijo, a partir de los códigos ya usados.
 * Devuelve la parte variable con 3 dígitos (001, 002…). Ignora los códigos que
 * no siguen ese patrón (por ejemplo los antiguos "DEMO-001").
 */
export function siguienteNumero(
    codigos: readonly string[],
    prefijo: string,
    minimo = 1,
): string {
    let mayor = minimo - 1;
    for (const codigo of codigos) {
        const resto = sinPrefijo(codigo, prefijo);
        if (!/^\d+$/.test(resto)) continue;
        const numero = Number(resto);
        if (numero > mayor) mayor = numero;
    }
    return String(mayor + 1).padStart(3, '0');
}
