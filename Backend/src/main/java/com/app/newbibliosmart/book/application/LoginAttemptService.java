package com.app.newbibliosmart.book.application;

import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Límite de intentos de inicio de sesión.
 *
 * Regla: 5 fallos consecutivos para el mismo usuario bloquean el login durante
 * 15 minutos. Un inicio de sesión correcto limpia el contador.
 *
 * El contador vive en memoria: es suficiente para el laboratorio y no añade una
 * tabla nueva. Al reiniciar el backend se reinician los contadores, lo cual es
 * aceptable para esta práctica. En producción se usaría Redis o una tabla con
 * índice por usuario/IP.
 *
 * La clave es el username normalizado (minúsculas y sin espacios), así que
 * "Profesor" y "profesor" comparten el mismo contador.
 */
@Service
public class LoginAttemptService {

    static final int MAX_INTENTOS = 5;
    static final Duration BLOQUEO = Duration.ofMinutes(15);

    private final Map<String, Registro> registros = new ConcurrentHashMap<>();

    /** Lanza DemasiadosIntentosException si el usuario sigue bloqueado. */
    public void verificarPermitido(String username) {
        String clave = clave(username);
        Registro registro = registros.get(clave);
        if (registro == null || registro.bloqueadoHasta == null) {
            return;
        }

        Instant ahora = Instant.now();
        if (ahora.isBefore(registro.bloqueadoHasta)) {
            long minutos = Math.max(
                    1,
                    Duration.between(ahora, registro.bloqueadoHasta).toMinutes() + 1);
            throw new DemasiadosIntentosException(minutos);
        }

        // El bloqueo ya expiró: se limpia para empezar de cero.
        registros.remove(clave);
    }

    /** Suma un fallo y, al llegar a 5, fija el bloqueo de 15 minutos. */
    public void registrarFallo(String username) {
        String clave = clave(username);
        registros.compute(clave, (k, existente) -> {
            Registro registro = existente == null ? new Registro() : existente;
            registro.fallos++;
            if (registro.fallos >= MAX_INTENTOS) {
                registro.bloqueadoHasta = Instant.now().plus(BLOQUEO);
            }
            return registro;
        });
    }

    /** Un login correcto borra el historial de fallos. */
    public void registrarExito(String username) {
        registros.remove(clave(username));
    }

    private String clave(String username) {
        return username == null ? "" : username.trim().toLowerCase(Locale.ROOT);
    }

    private static final class Registro {
        private int fallos;
        private Instant bloqueadoHasta;
    }
}
