package com.app.newbibliosmart.book.infrastructure.adapter.in.web;

import com.app.newbibliosmart.book.application.DemasiadosIntentosException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.MultipartException;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, Object>> manejarIllegalArgument(
            IllegalArgumentException exception) {
        return respuesta(HttpStatus.BAD_REQUEST, exception.getMessage());
    }

    /**
     * Respuestas de conflicto lanzadas por los servicios (ResponseStatusException).
     * Sin este manejador Spring devolvía el cuerpo sin el campo "mensaje".
     */
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, Object>> manejarEstado(
            ResponseStatusException exception) {
        HttpStatus estado = HttpStatus.resolve(exception.getStatusCode().value());
        if (estado == null) {
            estado = HttpStatus.INTERNAL_SERVER_ERROR;
        }
        String mensaje = exception.getReason() == null
                ? estado.getReasonPhrase()
                : exception.getReason();
        return respuesta(estado, mensaje);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, Object>> manejarIntegridad(
            DataIntegrityViolationException exception) {
        String detalle = exception.getMostSpecificCause().getMessage();
        String texto = detalle == null ? "" : detalle.toLowerCase();

        String mensaje;
        if (texto.contains("editorial_nombre_key")) {
            mensaje = "Ya existe una editorial con ese nombre.";
        } else if (texto.contains("libro_isbn_key")) {
            mensaje = "Ya existe un libro con ese ISBN.";
        } else if (texto.contains("ejemplar_codigo_key")) {
            mensaje = "Ya existe un ejemplar con ese código.";
        } else if (texto.contains("uk_libro_autor")) {
            mensaje = "Ese autor ya está asociado a ese libro.";
        } else if (texto.contains("ux_rol_nombre_rol")) {
            // Respaldo de la comprobación del servicio si dos altas llegan a la vez (V9).
            mensaje = "Ya existe un rol con ese nombre.";
        } else if (texto.contains("fk_libro_editorial")) {
            mensaje = "No se puede eliminar la editorial porque tiene libros asociados.";
        } else if (texto.contains("fk_ejemplar_libro") || texto.contains("fk_libro_autor_libro")) {
            mensaje = "No se puede eliminar el libro porque tiene ejemplares o autores asociados.";
        } else if (texto.contains("fk_prestamo_ejemplar")) {
            mensaje = "No se puede eliminar el ejemplar porque tiene préstamos registrados.";
        } else if (texto.contains("fk_prestamo_lector")
                || texto.contains("fk_reserva_lector")
                || texto.contains("fk_sancion_lector")) {
            mensaje = "No se puede eliminar el lector porque tiene movimientos registrados.";
        } else if (texto.contains("fk_lector_usuario")) {
            mensaje = "No se puede eliminar el usuario porque tiene una ficha de lector asociada.";
        } else if (texto.contains("fk_usuario_rol")) {
            mensaje = "No se puede eliminar el rol porque tiene usuarios asignados.";
        } else if (texto.contains("fk_renovacion_prestamo")) {
            mensaje = "No se puede eliminar el préstamo porque tiene renovaciones registradas.";
        } else {
            mensaje = "El dato infringe una restricción de unicidad o integridad de la base de datos.";
        }

        return respuesta(HttpStatus.CONFLICT, mensaje);
    }

    /**
     * Bloqueo optimista (bloque 11): dos personas editaron el mismo registro.
     * Hibernate lanza esta excepción cuando la versión cambió entre la lectura
     * y el UPDATE. Se responde 409 con el mismo texto que Versionado.
     */
    @ExceptionHandler(OptimisticLockingFailureException.class)
    public ResponseEntity<Map<String, Object>> manejarBloqueoOptimista(
            OptimisticLockingFailureException exception) {
        return respuesta(HttpStatus.CONFLICT,
                "Otra persona modificó este registro mientras lo editabas. "
                        + "Recarga la pantalla y vuelve a intentarlo.");
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> manejarValidacion(
            MethodArgumentNotValidException exception) {
        String mensaje = exception.getBindingResult()
                .getFieldErrors()
                .stream()
                .findFirst()
                .map(error -> error.getDefaultMessage())
                .orElse("Datos inválidos");

        return respuesta(HttpStatus.BAD_REQUEST, mensaje);
    }

    // Guía 11: credenciales incorrectas o usuario inactivo.
    // Guía 13: archivo demasiado grande o petición multipart inválida.
    // P06 de la guía espera 400; por eso el exceso de tamaño también responde 400.
    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<Map<String, Object>> manejarArchivoGrande(
            MaxUploadSizeExceededException exception) {
        return respuesta(HttpStatus.BAD_REQUEST, "La foto supera el límite de 4 MB.");
    }

    @ExceptionHandler(MultipartException.class)
    public ResponseEntity<Map<String, Object>> manejarMultipart(
            MultipartException exception) {
        return respuesta(HttpStatus.BAD_REQUEST, "La petición multipart no es válida.");
    }

    @ExceptionHandler(BadCredentialsException.class)
    public ResponseEntity<Map<String, Object>> manejarCredenciales(
            BadCredentialsException exception) {
        return respuesta(HttpStatus.UNAUTHORIZED, exception.getMessage());
    }

    @ExceptionHandler(DisabledException.class)
    public ResponseEntity<Map<String, Object>> manejarUsuarioInactivo(
            DisabledException exception) {
        return respuesta(HttpStatus.UNAUTHORIZED, exception.getMessage());
    }

    /**
     * Límite de intentos de login: 429 Too Many Requests.
     * Se incluye Retry-After (segundos) para que un cliente pueda esperar.
     */
    @ExceptionHandler(DemasiadosIntentosException.class)
    public ResponseEntity<Map<String, Object>> manejarDemasiadosIntentos(
            DemasiadosIntentosException exception) {
        Map<String, Object> cuerpo = new LinkedHashMap<>();
        cuerpo.put("fechaHora", LocalDateTime.now());
        cuerpo.put("estado", HttpStatus.TOO_MANY_REQUESTS.value());
        cuerpo.put("error", HttpStatus.TOO_MANY_REQUESTS.getReasonPhrase());
        cuerpo.put("mensaje", exception.getMessage());

        return ResponseEntity
                .status(HttpStatus.TOO_MANY_REQUESTS)
                .header("Retry-After", String.valueOf(exception.getMinutos() * 60L))
                .body(cuerpo);
    }

    private ResponseEntity<Map<String, Object>> respuesta(HttpStatus estado, String mensaje) {
        Map<String, Object> respuesta = new LinkedHashMap<>();
        respuesta.put("fechaHora", LocalDateTime.now());
        respuesta.put("estado", estado.value());
        respuesta.put("error", estado.getReasonPhrase());
        respuesta.put("mensaje", mensaje);

        return ResponseEntity
                .status(estado)
                .body(respuesta);
    }
}
