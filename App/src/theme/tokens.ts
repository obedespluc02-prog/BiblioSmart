import type { ViewStyle } from 'react-native';

/**
 * Tokens visuales mínimos (Etapa 17).
 *
 * Evitan los números sueltos repartidos por las pantallas: los radios, la
 * sombra discreta y la altura táctil mínima se cambian aquí una sola vez.
 */
export const RADIO = {
    chico: 10,
    medio: 12,
    grande: 16,
    pildora: 999,
} as const;

/** Altura mínima cómoda para pulsar con el pulgar (Material y HIG). */
export const ALTURA_TOQUE = 48;

/**
 * Tipografía mínima del sistema visual.
 * Solo se centralizan los tamaños de botón por ahora; los títulos de pantalla
 * conservan su estilo en cada archivo hasta migrarlos uno a uno.
 */
export const TIPOGRAFIA = {
    boton: 15,
    botonCompacto: 13,
    botonSubtitulo: 12,
} as const;

/** Sombra muy discreta para botones y tarjetas sobre fondo claro. */
export const SOMBRA_SUAVE: ViewStyle = {
    shadowColor: '#0B2233',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
};
