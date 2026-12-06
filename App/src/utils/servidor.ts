/**
 * Utilidades puras para resolver la dirección del backend (bloque 14).
 *
 * El problema: `EXPO_PUBLIC_API_URL` se incrusta en el APK al compilar, así que
 * un APK hecho con `192.168.1.12` solo funciona en esa red. La solución es
 * guardar la dirección en el teléfono y, si no responde, buscarla en la red
 * local. Estas funciones no tocan la red ni el almacenamiento: solo validan y
 * calculan texto, por eso se prueban con Vitest sin emulador.
 */

/** Puerto del backend en el laboratorio. La pantalla permite cambiarlo. */
export const PUERTO_POR_DEFECTO = 8080;

/** Valida una IPv4 escrita en notación decimal (192.168.1.57). */
export function ipv4Valida(ip: string): boolean {
    const partes = ip.trim().split('.');
    if (partes.length !== 4) return false;
    return partes.every(parte => /^\d{1,3}$/.test(parte) && Number(parte) <= 255);
}

/**
 * Normaliza lo que escribe el usuario y devuelve siempre una base terminada en
 * `/api`, o `null` si no es una dirección válida.
 *
 * Acepta `192.168.1.12:8080`, `http://192.168.1.12:8080` y
 * `http://192.168.1.12:8080/api/`; todas terminan en
 * `http://192.168.1.12:8080/api`.
 */
export function normalizarUrlServidor(texto: string): string | null {
    const limpio = texto.trim().replace(/\s+/g, '');
    if (!limpio) return null;

    const conEsquema = /^https?:\/\//i.test(limpio) ? limpio : `http://${limpio}`;
    const sinBarra = conEsquema.replace(/\/+$/, '');
    const partes = /^(https?):\/\/([a-z0-9.\-]+|\[[0-9a-f:]+\])(?::(\d{1,5}))?(\/.*)?$/i.exec(sinBarra);
    if (!partes) return null;

    const esquema = partes[1].toLowerCase();
    const host = partes[2];
    const puerto = partes[3];
    if (puerto !== undefined) {
        const numero = Number(puerto);
        if (!Number.isInteger(numero) || numero < 1 || numero > 65535) return null;
    }

    let ruta = (partes[4] ?? '').replace(/\/+$/, '');
    if (!/\/api$/i.test(ruta)) ruta = `${ruta}/api`;

    return `${esquema}://${host}${puerto ? `:${puerto}` : ''}${ruta}`;
}

/** `192.168.1.57` -> `192.168.1.` (la subred /24 que se escanea). */
export function prefijoSubred(ip: string): string | null {
    if (!ipv4Valida(ip)) return null;
    const [a, b, c] = ip.trim().split('.');
    return `${a}.${b}.${c}.`;
}

/**
 * Las 254 direcciones posibles de la subred del teléfono, ya como base de API.
 * Se excluye la propia IP del teléfono y las que indique el llamador.
 */
export function candidatosSubred(
    ip: string,
    puerto: number = PUERTO_POR_DEFECTO,
    excluir: string[] = [],
): string[] {
    const prefijo = prefijoSubred(ip);
    if (!prefijo) return [];

    const fuera = new Set(excluir.filter(ipv4Valida));
    fuera.add(ip.trim());

    const lista: string[] = [];
    for (let numero = 1; numero <= 254; numero++) {
        const host = `${prefijo}${numero}`;
        if (!fuera.has(host)) lista.push(`http://${host}:${puerto}/api`);
    }
    return lista;
}

/** Quita `/api` para llegar a `/actuator/health`, que vive en la raíz. */
export function origenDeUrl(url: string): string {
    return url.replace(/\/api\/?$/i, '').replace(/\/+$/, '');
}

/** `http://192.168.1.12:8080/api` -> `192.168.1.12:8080` (para mostrar). */
export function direccionCorta(url: string): string {
    return url.replace(/^https?:\/\//i, '').replace(/\/api\/?$/i, '');
}

/**
 * Bloque 16: ¿la dirección es una IPv4 privada (candidata a escanear en la red)?
 * Una URL pública (HTTPS o un dominio) no se busca en la red local: se usa tal
 * cual y el cliente HTTP decide si responde con su timeout normal.
 */
export function esDireccionLocal(url: string): boolean {
    const coincidencia = /^https?:\/\/([^/:]+)/i.exec(url);
    if (!coincidencia) return false;
    const host = coincidencia[1];
    if (!ipv4Valida(host)) return false;

    const [a, b] = host.split('.').map(Number);
    return a === 10
        || (a === 172 && b >= 16 && b <= 31)
        || (a === 192 && b === 168)
        || (a === 169 && b === 254);
}
