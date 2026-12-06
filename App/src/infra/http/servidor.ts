/**
 * Dirección del backend en memoria (bloque 14).
 *
 * Este archivo NO importa módulos nativos a propósito: `apiClient` lo usa y así
 * sigue siendo comprobable con Node. El trabajo con SecureStore y expo-network
 * vive en `servidorLocal.ts`, que se registra aquí al cargarse (lo importa
 * `AuthContext` al arrancar la app).
 *
 * Orden de resolución:
 *   1. la dirección guardada en el teléfono (si existe);
 *   2. `EXPO_PUBLIC_API_URL` del `.env` como valor de fábrica;
 *   3. descubrimiento en la red local cuando una petición no conecta.
 */

/** Valor de fábrica: el del `.env`, o el host del emulador Android. */
export const URL_POR_DEFECTO = process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:8080/api';

let urlActual: string | null = null;
let descubridor: (() => Promise<string | null>) | null = null;
let enCurso: Promise<string | null> | null = null;

/** Base que deben usar todas las peticiones (`.../api`). */
export function urlApiActual(): string {
    return urlActual ?? URL_POR_DEFECTO;
}

/** La guardada por el usuario, o `null` si aún se usa la de fábrica. */
export function urlGuardada(): string | null {
    return urlActual;
}

export function establecerUrlServidor(url: string | null): void {
    urlActual = url;
}

/** Lo llama `servidorLocal.ts` al cargarse; en pruebas queda sin registrar. */
export function configurarDescubridor(fn: (() => Promise<string | null>) | null): void {
    descubridor = fn;
}

/**
 * Busca el servidor una sola vez aunque varias peticiones fallen a la vez:
 * todas comparten la misma promesa en lugar de lanzar varios escaneos.
 */
export function descubrirServidor(): Promise<string | null> {
    if (!descubridor) return Promise.resolve(null);
    if (!enCurso) {
        enCurso = descubridor().finally(() => {
            enCurso = null;
        });
    }
    return enCurso;
}
