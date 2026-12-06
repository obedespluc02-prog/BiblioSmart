-- Guía 11: credenciales de acceso para la tabla usuario.
-- No se crean entidades nuevas: solo se agregan las dos columnas que
-- faltaban para poder iniciar sesión (identificador único y hash BCrypt).

ALTER TABLE usuario
    ADD COLUMN IF NOT EXISTS username VARCHAR(80);

ALTER TABLE usuario
    ADD COLUMN IF NOT EXISTS password_hash VARCHAR(100);

CREATE UNIQUE INDEX IF NOT EXISTS ux_usuario_username
    ON usuario (username);

COMMENT ON COLUMN usuario.username IS 'Nombre de usuario para iniciar sesión (único).';
COMMENT ON COLUMN usuario.password_hash IS 'Contraseña cifrada con BCrypt; nunca en texto plano.';
