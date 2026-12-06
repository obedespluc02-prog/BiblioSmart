import { File } from 'expo-file-system';
import { apiRequest, hayToken } from './apiClient';

/** Respuesta real del backend: FotoLibroResponse { filename, size, libroId }. */
export type FotoRespuesta = {
    filename: string;
    size: number;
    libroId: number;
};

/**
 * Guía 13: sube una imagen local a POST /libros/{id}/foto como multipart.
 *
 * - Expo SDK 58 usa su propio fetch: FormData solo acepta Blob o File, no el
 *   objeto { uri, name, type } de React Native (error "Unsupported FormDataPart
 *   implementation"). Por eso el archivo se envuelve con File de expo-file-system.
 * - NO se fija Content-Type: el runtime agrega el boundary de multipart.
 * - Usa apiRequest con timeout de 120 s para conservar ApiError, la lectura de
 *   { mensaje } y el cierre automático de sesión cuando el backend responde 401.
 * - El backend valida el contenido real (magic bytes JPEG/PNG), no el MIME declarado.
 */
export async function enviarFotoLibro(
    libroId: number,
    uri: string,
    mimeType = 'image/jpeg',
): Promise<FotoRespuesta> {
    if (!Number.isSafeInteger(libroId) || libroId <= 0) {
        throw new Error('El ID del libro no es válido.');
    }
    if (!uri) {
        throw new Error('No hay una imagen para subir.');
    }
    if (!hayToken()) {
        throw new Error('Debes iniciar sesión antes de subir una foto.');
    }

    const extension = mimeType === 'image/png' ? 'png' : mimeType === 'image/jpeg' ? 'jpg' : null;
    if (!extension) {
        throw new Error('Formato no permitido: elige una imagen JPEG o PNG.');
    }

    // El fetch de Expo (SDK 58) convierte el FormData él mismo y solo entiende
    // Blob o File. File toma name y type del propio archivo; el backend valida
    // los magic bytes, así que el MIME declarado no decide nada.
    const archivo = new File(uri);
    if (!archivo.exists) {
        throw new Error('La imagen ya no está disponible en el dispositivo. Vuelve a elegirla.');
    }

    const formulario = new FormData();
    formulario.append('foto', archivo as unknown as Blob);

    return apiRequest<FotoRespuesta>(
        `/libros/${libroId}/foto`,
        { method: 'POST', body: formulario },
        120000,
    );
}

/**
 * Quita la portada del libro (DELETE /api/libros/{id}/foto).
 * El backend borra el archivo del disco y limpia `libro.foto_filename`.
 */
export async function eliminarFotoLibro(libroId: number): Promise<void> {
    if (!Number.isSafeInteger(libroId) || libroId <= 0) {
        throw new Error('El ID del libro no es válido.');
    }
    await apiRequest<void>(`/libros/${libroId}/foto`, { method: 'DELETE' });
}
