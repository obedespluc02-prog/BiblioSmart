import { apiRequest, jsonBody } from './apiClient';

/**
 * Adaptador REST de solicitudes de renovación (Guía 16).
 *
 *   POST /api/solicitudes-renovacion/mias          -> 201; el lector solicita
 *   GET  /api/solicitudes-renovacion/mias          -> solicitudes del lector
 *   GET  /api/solicitudes-renovacion?estado=...    -> lista (personal)
 *   POST /api/solicitudes-renovacion/{id}/aprobar  -> 200 (personal)
 *   POST /api/solicitudes-renovacion/{id}/rechazar -> 200 (personal)
 *
 * El lector nunca envía su id: el backend lo saca del token. La aprobación
 * crea la renovación real y extiende la fecha de vencimiento.
 */
export type EstadoSolicitudRenovacion = 'PENDIENTE' | 'APROBADA' | 'RECHAZADA';

export type SolicitudRenovacionDto = {
    id: number;
    idPrestamo: number;
    tituloLibro: string;
    codigoEjemplar: string;
    nroLector: string;
    nombreLector: string | null;
    fechaSolicitud: string;
    estado: EstadoSolicitudRenovacion;
    fechaResolucion: string | null;
    motivoRechazo: string | null;
    fechaVencimientoPrestamo: string;
    resueltoPor: string | null;
};

export const solicitudesRenovacionApi = {
    mias: () =>
        apiRequest<SolicitudRenovacionDto[]>('/solicitudes-renovacion/mias'),

    solicitar: (idPrestamo: number) =>
        apiRequest<SolicitudRenovacionDto>('/solicitudes-renovacion/mias', {
            method: 'POST',
            ...jsonBody({ idPrestamo }),
        }),

    listar: (estado?: EstadoSolicitudRenovacion) =>
        apiRequest<SolicitudRenovacionDto[]>(
            estado
                ? `/solicitudes-renovacion?estado=${estado}`
                : '/solicitudes-renovacion',
        ),

    aprobar: (id: number) =>
        apiRequest<SolicitudRenovacionDto>(
            `/solicitudes-renovacion/${id}/aprobar`,
            { method: 'POST' },
        ),

    rechazar: (id: number, motivo?: string) =>
        apiRequest<SolicitudRenovacionDto>(
            `/solicitudes-renovacion/${id}/rechazar`,
            { method: 'POST', ...jsonBody({ motivo }) },
        ),
};
