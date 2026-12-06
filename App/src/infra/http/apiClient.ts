import { descubrirServidor, urlApiActual } from './servidor';

/**
 * Cliente HTTP compartido (capa de infraestructura).
 *
 * BLOQUE 14/16: la dirección NO se fija al compilar. `urlApiActual()` devuelve la
 * que el propio código encontró y guardó en el teléfono; si una petición no
 * conecta, `descubrirServidor()` busca el backend en la red local y se reintenta
 * una vez. El usuario nunca escribe la IP. El `.env` queda solo como valor de
 * fábrica (o como URL pública HTTPS si algún día se despliega fuera del aula).
 *
 * EXPO_PUBLIC_ se incrusta en el JavaScript compilado: sirve para una URL pública,
 * NUNCA para contraseñas, tokens JWT o claves privadas.
 */

/**
 * Guía 11: token de la sesión actual.
 * Vive en memoria y lo configura AuthContext (que lo persiste en SecureStore).
 * Así esta capa no importa un módulo nativo y sigue siendo comprobable con Node.
 */
let tokenActual: string | null = null;
let alNoAutorizado: (() => void) | null = null;

export function configurarToken(token: string | null): void {
    tokenActual = token;
}

/** Guía 13: permite avisar antes de una subida si no hay sesión. */
export function hayToken(): boolean {
    return tokenActual !== null;
}

/**
 * Bloque 13: cabecera para recursos protegidos que no pasan por `apiRequest`
 * (por ejemplo, la imagen de portada que carga `expo-image`).
 */
export function cabeceraAutorizacion(): Record<string, string> {
    return tokenActual ? { Authorization: `Bearer ${tokenActual}` } : {};
}

export function configurarNoAutorizado(manejador: (() => void) | null): void {
    alNoAutorizado = manejador;
}

/** Error con código HTTP: distingue "el servidor respondió mal" de "no hubo conexión". */
export class ApiError extends Error {
    constructor(public status: number, message: string) {
        super(message);
        this.name = 'ApiError';
    }
}

/** Una página del servidor: los datos recortados y el total real de la tabla. */
export type Pagina<T> = {
    datos: T[];
    total: number;
    page: number;
    size: number;
};

/**
 * Petición JSON con timeout configurable (20 s por defecto; el túnel puede tardar en la primera petición).
 * Clasifica los cuatro desenlaces: éxito, error HTTP, JSON inválido y fallo de red.
 * Las subidas multipart pueden pasar un timeout mayor (Guía 13).
 */
async function peticion<T>(
    ruta: string,
    opciones: RequestInit = {},
    timeoutMs = 20000,
    reintento = false,
): Promise<{ datos: T; cabeceras: Headers }> {
    const controller = new AbortController();
    let abortado = false;
    const timeout = setTimeout(() => { abortado = true; controller.abort(); }, timeoutMs);
    try {
        const respuesta = await fetch(`${urlApiActual()}${ruta}`, {
            ...opciones,
            signal: controller.signal,
            headers: {
                Accept: 'application/json',
                ...(tokenActual ? { Authorization: `Bearer ${tokenActual}` } : {}),
                ...opciones.headers,
            },
        });
        const texto = await respuesta.text();
        let datos: unknown = null;
        if (texto) {
            try { datos = JSON.parse(texto); }
            catch { throw new ApiError(502, 'El servidor no envió JSON válido.'); }
        }
        if (!respuesta.ok) {
            // Guía 11: token vencido, alterado o ausente -> se cierra la sesión.
            if (respuesta.status === 401) {
                try {
                    alNoAutorizado?.();
                } catch {
                    // La pantalla que hizo la petición mostrará el mensaje del servidor.
                }
            }
            // El backend del proyecto devuelve { estado, error, mensaje } (GlobalExceptionHandler);
            // la guía usa { message }. Se aceptan ambos sin inventar campos nuevos.
            const cuerpo = datos && typeof datos === 'object'
                ? (datos as { message?: unknown; mensaje?: unknown })
                : null;
            const detalle = cuerpo && (cuerpo.message ?? cuerpo.mensaje) !== undefined
                ? String(cuerpo.message ?? cuerpo.mensaje)
                : `Respuesta HTTP ${respuesta.status}`;
            throw new ApiError(respuesta.status, detalle);
        }
        return { datos: datos as T, cabeceras: respuesta.headers };
    } catch (error) {
        if (error instanceof ApiError) throw error;

        // Bloque 14: la IP de la PC pudo cambiar (otra red u otro día). Se busca
        // una sola vez y, si aparece una dirección, se reintenta la petición.
        if (!reintento) {
            const encontrada = await descubrirServidor().catch(() => null);
            if (encontrada) return await peticion<T>(ruta, opciones, timeoutMs, true);
        }

        if (abortado || (error instanceof Error && error.name === 'AbortError')) {
            throw new Error(`El servidor no respondió en ${Math.round(timeoutMs / 1000)} segundos.`);
        }
        const detalle = error instanceof Error && error.message ? ` Detalle: ${error.message}` : '';
        throw new Error(
            'No se pudo conectar con el servidor. Comprueba que la PC esté encendida, ' +
            `el backend arrancado y el teléfono en la misma red Wi-Fi.${detalle}`,
        );
    } finally {
        clearTimeout(timeout);
    }
}

export async function apiRequest<T>(
    ruta: string,
    opciones: RequestInit = {},
    timeoutMs = 20000,
): Promise<T> {
    return (await peticion<T>(ruta, opciones, timeoutMs)).datos;
}

/**
 * Bloque 12: paginación real. Añade `?page=&size=` y lee `X-Total-Count`.
 * Si el servidor no enviara la cabecera, el total cae al tamaño de la página.
 */
export async function apiRequestPaginado<T>(
    ruta: string,
    page: number,
    size: number,
    opciones: RequestInit = {},
): Promise<Pagina<T>> {
    const separador = ruta.includes('?') ? '&' : '?';
    const { datos, cabeceras } = await peticion<T[]>(
        `${ruta}${separador}page=${page}&size=${size}`,
        opciones,
    );
    const lista = datos ?? [];
    const declarado = Number(cabeceras.get('X-Total-Count'));
    return {
        datos: lista,
        total: Number.isFinite(declarado) ? declarado : lista.length,
        page,
        size,
    };
}

/** Cuerpo JSON para POST/PUT: se combina con apiRequest. */
export function jsonBody(datos: unknown): RequestInit {
    return { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) };
}
