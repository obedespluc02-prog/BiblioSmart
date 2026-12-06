-- Guía 16: integridad y rendimiento.
--
-- 1) nro_lector era único solo en el servicio Java. El índice único evita que
--    dos peticiones simultáneas creen el mismo número de lector.
-- 2) PostgreSQL NO indexa automáticamente las claves foráneas. Estos índices
--    aceleran los JOIN y los DELETE con comprobación de integridad.

CREATE UNIQUE INDEX IF NOT EXISTS ux_lector_nro_lector
    ON lector (nro_lector);

CREATE INDEX IF NOT EXISTS ix_libro_id_editorial
    ON libro (id_editorial);

CREATE INDEX IF NOT EXISTS ix_libro_autor_id_libro
    ON libro_autor (id_libro);

CREATE INDEX IF NOT EXISTS ix_libro_autor_id_autor
    ON libro_autor (id_autor);

CREATE INDEX IF NOT EXISTS ix_ejemplar_id_libro
    ON ejemplar (id_libro);

CREATE INDEX IF NOT EXISTS ix_prestamo_id_lector
    ON prestamo (id_lector);

CREATE INDEX IF NOT EXISTS ix_prestamo_id_ejemplar
    ON prestamo (id_ejemplar);

CREATE INDEX IF NOT EXISTS ix_renovacion_id_prestamo
    ON renovacion (id_prestamo);

CREATE INDEX IF NOT EXISTS ix_reserva_id_lector
    ON reserva (id_lector);

CREATE INDEX IF NOT EXISTS ix_reserva_id_libro
    ON reserva (id_libro);

CREATE INDEX IF NOT EXISTS ix_sancion_id_lector
    ON sancion (id_lector);

CREATE INDEX IF NOT EXISTS ix_lector_id_usuario
    ON lector (id_usuario);
