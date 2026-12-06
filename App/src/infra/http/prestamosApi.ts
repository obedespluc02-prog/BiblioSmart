import { apiRequest, apiRequestPaginado, jsonBody } from './apiClient';

/**
 * Adaptador REST de préstamos (circulación).
 *
 *   GET  /api/prestamos                         -> lista (paginable con ?page=&size=)
 *   GET  /api/prestamos/mios                    -> préstamos del usuario conectado
 *   GET  /api/prestamos/mora                    -> préstamos vencidos con días de mora
 *   GET  /api/prestamos/{id}                    -> detalle
 *   GET  /api/prestamos/lector/{idLector}       -> historial de un lector
 *   POST /api/prestamos                         -> 201 { idLector, idEjemplar }
 *   POST /api/prestamos/{id}/devolver           -> 200; si hubo mora crea sanción
 *   (la devolución la registra el personal: no hay autoservicio del lector)
 *   POST /api/prestamos/{id}/renovar            -> 200 con la renovación (personal)
 *   (el lector ya no renueva directo: crea una solicitud en /api/solicitudes-renovacion)
 *   GET  /api/prestamos/{id}/renovaciones       -> historial de renovaciones
 *
 * Reglas que aplica el backend (la app NO las repite):
 * - máximo 3 préstamos activos por lector;
 * - una sanción ACTIVA bloquea nuevos préstamos;
 * - el ejemplar debe estar DISPONIBLE;
 * - al devolver con retraso se registra la sanción automáticamente.
 */
export type EstadoPrestamo = 'ACTIVO' | 'DEVUELTO';

export type PrestamoDto = {
    id: number;
    idLector: number;
    nroLector: string;
    idEjemplar: number;
    codigoEjemplar: string;
    idLibro: number;
    tituloLibro: string;
    fechaPrestamo: string;
    fechaVencimiento: string;
    fechaDevolucion: string | null;
    estado: EstadoPrestamo;
};

export type PrestamoEnMoraDto = {
    idPrestamo: number;
    idLector: number;
    nroLector: string;
    idEjemplar: number;
    codigoEjemplar: string;
    tituloLibro: string;
    fechaVencimiento: string;
    diasMora: number;
};

export type RenovacionDto = {
    id: number;
    idPrestamo: number;
    fechaRenovacion: string;
    nuevaFechaVencimiento: string;
};

/** Filtros que resuelve el servidor antes de paginar. */
export type FiltrosPrestamo = {
    estado?: EstadoPrestamo | '';
    /** Número de lector, código de ejemplar o título del libro. */
    texto?: string;
};

function consultaPrestamos(filtros: FiltrosPrestamo): string {
    const partes: string[] = [];
    if (filtros.estado) partes.push(`estado=${encodeURIComponent(filtros.estado)}`);
    if (filtros.texto?.trim()) partes.push(`texto=${encodeURIComponent(filtros.texto.trim())}`);
    return partes.length > 0 ? `?${partes.join('&')}` : '';
}

export const prestamosApi = {
    listar: () => apiRequest<PrestamoDto[]>('/prestamos'),

    /** Bloque 12: página real con total del servidor. */
    listarPagina: (page: number, size: number, filtros: FiltrosPrestamo = {}) =>
        apiRequestPaginado<PrestamoDto>(`/prestamos${consultaPrestamos(filtros)}`, page, size),

    mios: () => apiRequest<PrestamoDto[]>('/prestamos/mios'),

    porLector: (idLector: number) =>
        apiRequest<PrestamoDto[]>(`/prestamos/lector/${idLector}`),

    enMora: () => apiRequest<PrestamoEnMoraDto[]>('/prestamos/mora'),

    obtener: (id: number) => apiRequest<PrestamoDto>(`/prestamos/${id}`),

    registrar: (idLector: number, idEjemplar: number) =>
        apiRequest<PrestamoDto>('/prestamos', {
            method: 'POST',
            ...jsonBody({ idLector, idEjemplar }),
        }),

    devolver: (id: number) =>
        apiRequest<PrestamoDto>(`/prestamos/${id}/devolver`, { method: 'POST' }),

    renovar: (id: number) =>
        apiRequest<RenovacionDto>(`/prestamos/${id}/renovar`, { method: 'POST' }),

    renovaciones: (id: number) =>
        apiRequest<RenovacionDto[]>(`/prestamos/${id}/renovaciones`),
};
