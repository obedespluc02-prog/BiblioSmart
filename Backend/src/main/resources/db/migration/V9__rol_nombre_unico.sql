-- Bloque 17 (observación 4): el nombre del rol es único.
-- Antes la BD no lo impedía y RolService tampoco lo comprobaba: por API se
-- podían crear dos roles con el mismo nombre (p. ej. dos «LECTOR»).
-- El servicio responde 409 antes de insertar; este índice es el respaldo
-- ante dos peticiones simultáneas. Sin datos duplicados al aplicar (verificado).

CREATE UNIQUE INDEX IF NOT EXISTS ux_rol_nombre_rol ON rol (nombre_rol);
