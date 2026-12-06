-- Asocia la foto subida con su libro para poder descargarla después.
-- Antes el archivo quedaba en disco pero sin vínculo en la base de datos.
ALTER TABLE libro ADD COLUMN IF NOT EXISTS foto_filename VARCHAR(255);
