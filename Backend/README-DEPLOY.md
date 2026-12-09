# BiblioSmart API - despliegue en Render + Neon

Backend Spring Boot de BiblioSmart, preparado para ejecutarse en la nube con Docker.

## Variables de entorno

| Variable | Ejemplo / origen |
| --- | --- |
| `DB_URL` | `jdbc:postgresql://<host-neon>/neondb?sslmode=require` |
| `DB_USER` | usuario de Neon |
| `DB_PASSWORD` | contraseña de Neon |
| `APP_JWT_SECRET` | cadena aleatoria de 32+ caracteres |
| `JPA_SHOW_SQL` | `false` |
| `APP_UPLOADS_DIR` | `/tmp/archivos-dev` (disco efímero) |

Render inyecta `PORT` automáticamente. El health check es `/actuator/health`.

## Pasos

1. Crear el servicio web en Render desde este repositorio (runtime Docker, plan free).
2. Cargar las variables de entorno.
3. Verificar `https://<servicio>.onrender.com/actuator/health`.
4. Configurar la variable de repositorio `RENDER_URL` con la URL pública para el workflow `keep-alive`.

## Nota sobre fotos

Las portadas se guardan en `APP_UPLOADS_DIR`. En el plan gratuito de Render el disco es
efímero: las fotos se pierden al reiniciar. El alta de libros del docente no exige foto.
