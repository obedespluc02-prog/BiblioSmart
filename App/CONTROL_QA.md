# CONTROL DE CALIDAD — BIBLIOSMART

## Niveles distintos

- **Unitario:** pruebas TypeScript de validación y de reglas 1:N, sin red ni Android (`npx vitest run`).
- **Integración:** la app llama al Spring Boot real y se verifica el status HTTP y el DTO.
- **End-to-end manual:** se recorre la UI, REST y PostgreSQL con evidencia (captura + respuesta del servidor).
- **Seguridad:** sin token o con token inválido → `401`; recurso inexistente → error del backend, no una pantalla en blanco.

> Las pruebas unitarias no importan `react-native`, `expo-router` ni `apiClient`: solo funciones puras de `src/domain/` y el reducer de `src/state/`.

## Secuencia mínima reproducible

1. `npx tsc --noEmit` y documentar el resultado.
2. `npx vitest run` y capturar el conteo aprobado.
3. `npx expo-doctor` y registrar advertencias de compatibilidad.
4. Arrancar PostgreSQL y el backend Spring Boot (`app.auth.enabled=true`).
5. Abrir Expo (`npx expo start --lan`) en el teléfono o emulador.
6. Iniciar sesión con `profesor` / `bibliosmart123`.
7. Crear una editorial remota, guardar su ID y verificarla con `GET /api/editoriales`.
8. Crear dos libros con la misma editorial; intentar repetir un ISBN y comprobar que se rechaza.
9. Intentar eliminar una editorial con libros: la app lo impide y el backend responde `409`.
10. Apagar el backend y verificar que la app muestra un error de conexión explicativo (no “no existe el registro”).
11. Usar un token falso o vencido y documentar el `401`.
12. Probar la copia SQLite: descargar, editar sin conexión, sincronizar.
13. Solicitar el permiso de cámara solo al abrir la cámara (no al entrar a la pantalla).

## Matriz de aceptación

| Caso | Acción reproducible | Resultado esperado | Evidencia |
|---|---|---|---|
| P01 | `npx vitest run` | Ambas suites se ejecutan y aprueban | Captura de la terminal |
| P02 | Cambiar una expectativa por un valor incorrecto | La prueba falla con esperado/obtenido | Captura del fallo |
| P03 | Restaurar la expectativa y repetir | El conjunto vuelve a aprobar | Captura en verde |
| P04 | `npx tsc --noEmit` | Sin diagnósticos de TypeScript | Terminal |
| P05 | `npx expo-doctor` | Informa compatibilidad; sin errores nuevos | Terminal |
| P06 | Abrir la API con el backend apagado | Mensaje de red explicativo, sin pantalla rota | Captura del teléfono |
| P07 | Eliminar una editorial con libros desde la app y desde REST | La app lo impide; el backend responde `409` | Captura + status |
| P08 | Documentar un fallo real (causa y corrección) | Evidencia repetible por otra persona | Ficha de evidencia |
| N09 | Simular “vitest no encontrado” | `npm install --save-dev vitest` en la raíz de Expo | Terminal |
| N10 | Simular una prueba que importa `react-native` | Aislar el dominio; la prueba debe correr en Node | Mensaje de error |
| N11 | TypeScript aprueba pero la app falla | Demostrar que el tipado no cubre permisos, red ni navegación | Captura |
| N12 | `expo-doctor` marca paquetes incompatibles | Ajustar con `npx expo install --check`, no actualizar todo | Terminal |

## Trazabilidad de la arquitectura

| Elemento | Función que se debe señalar |
|---|---|
| Pantalla | Muestra datos y recibe eventos; no ejecuta SQL directamente. |
| Formulario | Valida y entrega un objeto consistente (`LibroForm` / `EditorialForm`). |
| Context / Hook | Estado compartido y cálculos derivados (`BibliotecaContext`, `useBibliotecaStats`). |
| Adaptador REST | Arma la petición y maneja JSON, status y red (`editorialesApi`, `librosApi`). |
| API Spring Boot | Aplica reglas, transacciones y seguridad (`app.auth.enabled`). |
| PostgreSQL | Conserva IDs, FK `libro.id_editorial → editorial.id_editorial` y restricciones. |

## Evidencias

Para cada caso registrar: identificador, precondiciones, procedimiento, resultado esperado, resultado obtenido, captura y corrección. **Nunca** subir tokens, contraseñas ni datos personales reales.

## Qué NO cubre esta guía

- Pruebas end-to-end automatizadas del emulador o del teléfono.
- Seguridad de un IAM empresarial (solo JWT del laboratorio).
- Rendimiento en varios dispositivos.
- Pruebas automáticas de la subida de fotos: se verifican manualmente (Guía 13).
