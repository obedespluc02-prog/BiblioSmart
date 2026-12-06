import { apiRequest } from './apiClient';

/**
 * Adaptador REST del tablero.
 *
 *   GET /api/dashboard -> DashboardResponse
 *
 * Cinco contadores calculados en el servidor: la app no los recalcula ni los
 * guarda. Si el tablero cambia es porque cambió PostgreSQL.
 */
export type ResumenDto = {
    prestamosActivos: number;
    prestamosEnMora: number;
    ejemplaresDisponibles: number;
    ejemplaresPrestados: number;
    reservasActivas: number;
};

export const dashboardApi = {
    resumen: () => apiRequest<ResumenDto>('/dashboard'),
};
