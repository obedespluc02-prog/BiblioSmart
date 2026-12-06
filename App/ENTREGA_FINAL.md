# BiblioSmart Mobile — Entrega del estudiante

## Datos obligatorios

- Nombre del estudiante:
- Nombre del proyecto individual y entidades 1:N: **BiblioSmart — Editorial (1) → Libro (N)**
- Repositorio y commit de entrega:
- Versiones: Expo SDK 58, React Native 0.88.0, React 19.3.0, Node 26.14.0
- APK de distribución de prueba (ruta o enlace):
- Backend y PostgreSQL disponibles mediante:

## Configuración de compilación

| Elemento | Valor |
|---|---|
| Perfil `preview` | APK instalable (`distribution: internal`) |
| Perfil `production` | AAB para tienda (`buildType: app-bundle`) |
| `android.package` | `com.bibliosmart.mobile` |
| Tráfico claro | `usesCleartextTraffic: true` (solo laboratorio; en producción usar HTTPS) |
| Variables públicas | Solo `EXPO_PUBLIC_API_URL` en `.env` |
| Secretos | Ninguno en `EXPO_PUBLIC_*`; el JWT vive en SecureStore |

## Evidencias mínimas

- [ ] Pantallas locales de **Editorial** y **Libro** (datos demo).
- [ ] CRUD REST de Editorial y Libro con la relación 1:N comprobada.
- [ ] Validación: **ISBN duplicado** rechazado y **eliminar editorial con libros** rechazado.
- [ ] Captura de `GET` exitoso y de errores `400`, `401` y `409`.
- [ ] Login y logout con token guardado en SecureStore.
- [ ] Copia SQLite sin conexión y sincronización manual.
- [ ] `npx vitest run` aprobado (22 pruebas) y `npx tsc --noEmit` sin errores.
- [ ] Permiso de cámara, selección de imagen y subida controlada (límite 4 MB).
- [ ] APK instalado y probado en teléfono o emulador, abierto **sin Metro**.

## Comandos de verificación

```powershell
npx tsc --noEmit
npx vitest run
npx expo-doctor
./scripts/verificar_entrega.ps1
```

## Defensa individual

Explica con tus palabras:

1. El flujo completo: formulario → validación (`validarLibro`) → estado/`dispatch` → adaptador REST (`librosApi`) → `apiRequest` → Spring Boot → JPA → PostgreSQL → refresco de la pantalla.
2. Por qué el móvil **nunca** conecta directamente a PostgreSQL.
3. Qué información vive en **memoria** (reducer), en **SQLite** (caché y cola de pendientes) y en el **servidor** (PostgreSQL).
4. Cómo se protege el token: SecureStore, cabecera `Authorization: Bearer` y `401` que cierra la sesión.
5. Por qué una editorial con libros no se puede eliminar: regla en `bibliotecaRules.ts`, en el reducer y en el backend (`409`).

## Límites conocidos

- El APK apunta a una URL definida al compilar. Un teléfono fuera de la Wi-Fi local necesita un backend con **HTTPS** accesible.
- No se publica en Google Play: esta entrega genera el APK/AAB, no ejecuta la revisión de la tienda.
- Las fotos se guardan en una carpeta local del backend, sin asociación en la base de datos (límite de la Guía 13).
