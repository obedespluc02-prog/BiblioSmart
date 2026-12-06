-- Guía 16, bloque 11: bloqueo optimista.
--
-- `version` es la columna que JPA (@Version) incrementa en cada actualización.
-- La app envía la versión que leyó; si en la base ya cambió, el PUT responde
-- 409 y no se sobrescribe el trabajo de otra persona.
--
-- Los registros existentes arrancan en 0. NOT NULL + DEFAULT para que la
-- validación de Hibernate (ddl-auto=validate) encuentre el tipo esperado.

ALTER TABLE editorial ADD COLUMN IF NOT EXISTS version BIGINT NOT NULL DEFAULT 0;
ALTER TABLE libro     ADD COLUMN IF NOT EXISTS version BIGINT NOT NULL DEFAULT 0;
ALTER TABLE usuario   ADD COLUMN IF NOT EXISTS version BIGINT NOT NULL DEFAULT 0;
