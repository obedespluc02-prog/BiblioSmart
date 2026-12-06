import { apiRequest, apiRequestPaginado, jsonBody } from './apiClient';

/**
 * Adaptador REST de sanciones.
 *
 *   GET   /api/sanciones                     -> lista completa (bibliotecario)
 *   GET   /api/sanciones/mias                -> sanciones del usuario conectado
 *   GET   /api/sanciones/{id}                -> detalle
 *   GET   /api/sanciones/lector/{idLector}   -> sanciones de un lector
 *   POST  /api/sanciones                     -> 201 { idLector, fechaFinal?, motivo }
 *   PATCH /api/sanciones/{id}/finalizar      -> marca CUMPLIDA y desbloquea préstamos
 *
 * La sanción la puede crear un bibliotecario a mano o el backend automáticamente
 * al devolver con mora. `fechaInicio` siempre la pone el servidor (hoy) y el
 * estado nace ACTIVA.
 */
export type EstadoSancion = 'ACTIVA' | 'CUMPLIDA';

export type SancionDto = {
    id: number;
    idLector: number;
    nroLector: string;
    fechaInicio: string;
    /** Puede ser null: una sanción sin fecha de fin se cierra al finalizarla. */
    fechaFinal: string | null;
    motivo: string;
    estado: EstadoSancion;
    /** Importe de la multa; 0 si la sanción solo bloquea. */
    monto: number;
};

export type SancionPayload = {
    idLector: number;
    /** null/ausente = sin fecha de fin. */
    fechaFinal?: string | null;
    motivo: string;
    /** Importe opcional; el backend lo guarda como 0 si no se envía. */
    monto?: number | null;
};

export const sancionesApi = {
    listar: () => apiRequest<SancionDto[]>('/sanciones'),

    /** Bloque 12: página real con total del servidor. */
    listarPagina: (page: number, size: number, idLector?: number) =>
        apiRequestPaginado<SancionDto>(
            `/sanciones${idLector === undefined ? '' : `?idLector=${idLector}`}`,
            page,
            size,
        ),

    mias: () => apiRequest<SancionDto[]>('/sanciones/mias'),

    porLector: (idLector: number) =>
        apiRequest<SancionDto[]>(`/sanciones/lector/${idLector}`),

    crear: (payload: SancionPayload) =>
        apiRequest<SancionDto>('/sanciones', { method: 'POST', ...jsonBody(payload) }),

    finalizar: (id: number) =>
        apiRequest<SancionDto>(`/sanciones/${id}/finalizar`, { method: 'PATCH' }),
};
