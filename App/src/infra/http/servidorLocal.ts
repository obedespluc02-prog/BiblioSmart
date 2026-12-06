import * as Network from 'expo-network';
import * as SecureStore from 'expo-secure-store';
import {
    candidatosSubred,
    esDireccionLocal,
    normalizarUrlServidor,
    origenDeUrl,
    prefijoSubred,
    PUERTO_POR_DEFECTO,
} from '../../utils/servidor';
import { configurarDescubridor, establecerUrlServidor, urlApiActual } from './servidor';

/**
 * Bloque 14: dirección del backend guardada en el teléfono + descubrimiento en
 * la red local.
 *
 * Es la única pieza de la resolución de la URL que habla con el dispositivo:
 * SecureStore (persistencia) y expo-network (IP del teléfono). El escaneo usa
 * `fetch` directo, no `apiClient`, para no depender de la dirección que se está
 * intentando averiguar.
 *
 * `_layout` no lo importa: lo importa `AuthContext`, que llama a
 * `inicializarServidor()` antes de restaurar la sesión.
 */

const CLAVE = 'bibliosmart.servidor';
const TIMEOUT_SONDEO = 700;
const CONCURRENCIA = 64;

/** Una petición corta al host; devuelve el código HTTP o `null` si no hay nada. */
async function estadoDe(url: string): Promise<number | null> {
    const control = new AbortController();
    const temporizador = setTimeout(() => control.abort(), TIMEOUT_SONDEO);
    try {
        const respuesta = await fetch(url, {
            signal: control.signal,
            headers: { Accept: 'application/json' },
        });
        return respuesta.status;
    } catch {
        return null;
    } finally {
        clearTimeout(temporizador);
    }
}

/**
 * ¿Esta dirección es nuestro backend?
 * - `/actuator/health` es público y responde 200 con `{"status":"UP"}`.
 * - 401/403 también cuentan: hay servidor, solo pide sesión.
 * - Si la versión no tuviera actuator, se comprueba `/api/editoriales`.
 */
async function esBackend(urlBase: string): Promise<boolean> {
    const salud = await estadoDe(`${origenDeUrl(urlBase)}/actuator/health`);
    if (salud === 200 || salud === 401 || salud === 403) return true;
    if (salud === 404) {
        const api = await estadoDe(`${urlBase}/editoriales`);
        return api === 200 || api === 401 || api === 403;
    }
    return false;
}

/** Prueba en lotes para no abrir 254 conexiones a la vez. */
async function escanear(urls: string[]): Promise<string | null> {
    for (let inicio = 0; inicio < urls.length; inicio += CONCURRENCIA) {
        const lote = urls.slice(inicio, inicio + CONCURRENCIA);
        const resultados = await Promise.all(
            lote.map(async url => ({ url, encontrado: await esBackend(url) })),
        );
        const hallado = resultados.find(resultado => resultado.encontrado);
        if (hallado) return hallado.url;
    }
    return null;
}

/**
 * Busca el backend en la subred del teléfono.
 * Devuelve la base encontrada (`http://IP:8080/api`) o `null`.
 * En datos móviles no se escanea: no hay red local que recorrer.
 */
export async function buscarEnRed(puerto: number = PUERTO_POR_DEFECTO): Promise<string | null> {
    try {
        const estado = await Network.getNetworkStateAsync();
        if (estado.type === Network.NetworkStateType.CELLULAR) return null;

        const ip = await Network.getIpAddressAsync();
        if (!prefijoSubred(ip)) return null;

        return await escanear(candidatosSubred(ip, puerto));
    } catch {
        // Sin permiso de red o módulo no disponible: se informa "no encontrado".
        return null;
    }
}

/** Guarda la dirección normalizada y la deja activa. */
export async function guardarServidor(url: string): Promise<string> {
    const normalizada = normalizarUrlServidor(url);
    if (!normalizada) {
        throw new Error('Dirección no válida. Ejemplo: 192.168.1.12:8080');
    }
    establecerUrlServidor(normalizada);
    try {
        await SecureStore.setItemAsync(CLAVE, normalizada);
    } catch {
        // En web o sin SecureStore queda activa solo para esta sesión.
    }
    return normalizada;
}

/** Vuelve al valor de fábrica del `.env`. */
export async function restablecerServidor(): Promise<void> {
    establecerUrlServidor(null);
    try {
        await SecureStore.deleteItemAsync(CLAVE);
    } catch {
        // Nada que borrar.
    }
}

/** Lee la dirección guardada al abrir la app. */
export async function inicializarServidor(): Promise<string> {
    try {
        const guardada = await SecureStore.getItemAsync(CLAVE);
        const normalizada = guardada ? normalizarUrlServidor(guardada) : null;
        if (normalizada) establecerUrlServidor(normalizada);
    } catch {
        // Se usa el valor de fábrica.
    }
    return urlApiActual();
}

/** Prueba una dirección sin guardarla (botón «Probar»). */
export async function probarServidor(url: string): Promise<boolean> {
    const normalizada = normalizarUrlServidor(url);
    if (!normalizada) return false;
    return esBackend(normalizada);
}

/**
 * Lo que ejecuta `apiClient` cuando una petición no conecta:
 * 1. si la dirección actual responde, fue un fallo puntual y se reintenta;
 * 2. si no, se escanea la red y se guarda la que aparezca.
 */
async function buscarYGuardar(): Promise<string | null> {
    const actual = urlApiActual();

    // Una URL pública (dominio/HTTPS) no se busca en la red del teléfono: se usa
    // tal cual y el cliente HTTP decide si responde con su timeout normal.
    if (!esDireccionLocal(actual)) return actual;

    if (await esBackend(actual)) return actual;

    const encontrada = await buscarEnRed();
    if (!encontrada) return null;

    try {
        return await guardarServidor(encontrada);
    } catch {
        return encontrada;
    }
}

/**
 * Bloque 16: deja lista una dirección que responda **antes** de iniciar sesión.
 * Si la IP guardada ya no existe (la PC cambió de red), la busca y la guarda.
 * Devuelve `null` si no hay backend alcanzable; así la pantalla de login puede
 * avisar en 3 s en vez de esperar el timeout de una dirección muerta.
 */
export async function asegurarServidor(): Promise<string | null> {
    return buscarYGuardar();
}

// A partir de aquí, apiClient ya sabe descubrir la dirección por su cuenta.
configurarDescubridor(buscarYGuardar);
