import { apiRequest, apiRequestPaginado, jsonBody } from './apiClient';
import type { EditorialFormValue } from '../../domain/validaciones';

/**
 * DTO real de tu backend: `EditorialResponse { id, nombre, version }`.
 * No se agregan `correo` ni `activo`: el backend no los tiene.
 *
 * `version` la mantiene el bloqueo optimista (bloque 11): se guarda al leer y
 * se reenvía en el PUT; si cambió en la base, el backend responde 409.
 */
export type EditorialDto = EditorialFormValue & { id: number; version: number };

/**
 * Adaptador REST de editoriales (entidad padre).
 * Rutas verificadas contra EditorialController: /api/editoriales
 *   GET     /editoriales        -> lista
 *   GET     /editoriales/{id}   -> detalle
 *   POST    /editoriales        -> 201 con el registro creado
 *   PUT     /editoriales/{id}   -> 200 con el registro actualizado (409 si la versión cambió)
 *   DELETE  /editoriales/{id}   -> 204 sin cuerpo (409 si tiene libros)
 */
export const editorialesApi = {
    listar: () => apiRequest<EditorialDto[]>('/editoriales'),
    /** Bloque 12: página real con total del servidor. */
    listarPagina: (page: number, size: number) =>
        apiRequestPaginado<EditorialDto>('/editoriales', page, size),
    obtener: (id: number) => apiRequest<EditorialDto>(`/editoriales/${id}`),
    crear: (valor: EditorialFormValue) =>
        apiRequest<EditorialDto>('/editoriales', { method: 'POST', ...jsonBody(valor) }),
    editar: (id: number, valor: EditorialFormValue, version: number) =>
        apiRequest<EditorialDto>(`/editoriales/${id}`, {
            method: 'PUT',
            ...jsonBody({ ...valor, version }),
        }),
    eliminar: (id: number) => apiRequest<void>(`/editoriales/${id}`, { method: 'DELETE' }),
};
