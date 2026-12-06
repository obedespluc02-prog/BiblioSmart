import { apiRequest, apiRequestPaginado, jsonBody } from './apiClient';

/**
 * Adaptador REST de reservas.
 *
 *   GET    /api/reservas            -> lista completa (personal)
 *   POST   /api/reservas            -> 201 { idLector, idLibro } (personal)
 *   GET    /api/reservas/mias       -> reservas del usuario conectado
 *   POST   /api/reservas/mias       -> 201 { idLibro }; el lector sale del token
 *   DELETE /api/reservas/mias/{id}  -> 200; solo si la reserva es del lector del token
 *   DELETE /api/reservas/{id}       -> 200; cancelación administrativa (personal)
 *   POST   /api/reservas/liberar-vencidas -> marca VENCIDA las que pasaron el plazo
 *
 * El endpoint /mias es el importante para la app: el lector nunca envía su propio
 * id, así no puede reservar en nombre de otro; al cancelar, el servicio comprueba
 * que la reserva pertenezca al lector del token.
 */
export type EstadoReserva = 'ACTIVA' | 'PRIORIZADA' | 'ATENDIDA' | 'VENCIDA' | 'CANCELADA';

export type ReservaDto = {
    id: number;
    /** Necesarios para encadenar la reserva con el alta de préstamo. */
    idLector: number;
    idLibro: number;
    tituloLibro: string;
    nroLector: string;
    fechaReserva: string;
    fechaLimiteRetiro: string;
    estado: EstadoReserva;
};

export const reservasApi = {
    /** `page`/`size` son opcionales: el backend recorta y publica X-Total-Count. */
    listar: (page?: number, size?: number, estado?: EstadoReserva, idLector?: number) => {
        const partes: string[] = [];
        if (estado) partes.push(`estado=${encodeURIComponent(estado)}`);
        if (idLector !== undefined) partes.push(`idLector=${idLector}`);
        if (page !== undefined || size !== undefined) {
            partes.push(`page=${page ?? 0}`, `size=${size ?? 100}`);
        }
        const consulta = partes.length > 0 ? `?${partes.join('&')}` : '';
        return apiRequest<ReservaDto[]>(`/reservas${consulta}`);
    },

    /** Bloque 12: página real con total del servidor. */
    listarPagina: (page: number, size: number) =>
        apiRequestPaginado<ReservaDto>('/reservas', page, size),

    mias: () => apiRequest<ReservaDto[]>('/reservas/mias'),

    /** Reservas de un lector concreto (ficha del lector). */
    porLector: (idLector: number) =>
        apiRequest<ReservaDto[]>(`/reservas/lector/${idLector}`),

    /** Reserva a nombre de un lector (personal). El lector debe tener ficha. */
    crear: (idLector: number, idLibro: number) =>
        apiRequest<ReservaDto>('/reservas', {
            method: 'POST',
            ...jsonBody({ idLector, idLibro }),
        }),

    crearMia: (idLibro: number) =>
        apiRequest<ReservaDto>('/reservas/mias', {
            method: 'POST',
            ...jsonBody({ idLibro }),
        }),

    cancelar: (id: number) =>
        apiRequest<ReservaDto>(`/reservas/${id}`, { method: 'DELETE' }),

    /** Marca VENCIDA las reservas que pasaron su fecha límite de retiro. */
    liberarVencidas: () =>
        apiRequest<ReservaDto[]>('/reservas/liberar-vencidas', { method: 'POST' }),

    /** Cancelación del lector: el backend comprueba que la reserva sea suya. */
    cancelarMia: (id: number) =>
        apiRequest<ReservaDto>(`/reservas/mias/${id}`, { method: 'DELETE' }),
};
