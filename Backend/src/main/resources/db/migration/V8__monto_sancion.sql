-- Etapa 16, bloque 17: importe de la multa en la sanción.
--
-- Hasta ahora una sanción solo bloqueaba nuevos préstamos. La app y el
-- personal necesitan mostrar cuánto debe el lector: las sanciones automáticas
-- por mora calculan monto = días de retraso * tarifa configurada, y las
-- manuales permiten indicar un importe (0 si solo bloquea).

ALTER TABLE sancion
    ADD COLUMN IF NOT EXISTS monto NUMERIC(10, 2) NOT NULL DEFAULT 0;
