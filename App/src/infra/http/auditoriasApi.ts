import { apiRequest, apiRequestPaginado } from './apiClient';

/**
 * Adaptador REST de la auditoría del sistema.
 *
 *   GET /api/auditorias         -> lista de movimientos (solo personal)
 *   GET /api/auditorias/{id}    -> detalle
 *
 * Cada escritura del backend (alta, edición, borrado, préstamo, sanción…) deja
 * una fila con el usuario del token. La app solo consulta: no se escribe ni se
 * borra auditoría desde el móvil.
 */
export type AuditoriaDto = {
    id: number;
    entidadAfectada: string;
    idRegistro: number | null;
    accion: string;
    fechaHora: string;
    usuarioResponsable: string;
};

export const auditoriasApi = {
    /** `page`/`size` son opcionales: el backend recorta y publica X-Total-Count. */
    listar: (page?: number, size?: number) => {
        const consulta = page === undefined && size === undefined
            ? ''
            : `?page=${page ?? 0}&size=${size ?? 50}`;
        return apiRequest<AuditoriaDto[]>(`/auditorias${consulta}`);
    },

    /** Bloque 12: página real con el total que publica el servidor. */
    listarPagina: (page: number, size: number) =>
        apiRequestPaginado<AuditoriaDto>('/auditorias', page, size),

    obtener: (id: number) => apiRequest<AuditoriaDto>(`/auditorias/${id}`),
};
