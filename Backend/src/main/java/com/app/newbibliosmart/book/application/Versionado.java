package com.app.newbibliosmart.book.application;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/**
 * Bloqueo optimista (bloque 11).
 *
 * Compara la versión que envía la app con la que hay en la base antes de
 * guardar. Si no coinciden, alguien más editó el registro: se responde 409 y
 * NO se sobrescribe su trabajo. La columna `version` la incrementa Hibernate
 * (@Version) en cada UPDATE, así que también protege si dos peticiones llegan
 * a la vez (en ese caso salta ObjectOptimisticLockingFailureException).
 */
public final class Versionado {

    public static final String MENSAJE_CONFLICTO =
            "Otra persona modificó este registro mientras lo editabas. "
                    + "Recarga la pantalla y vuelve a intentarlo.";

    private Versionado() {
    }

    /**
     * @param versionActual  versión leída de la base
     * @param versionEnviada versión que manda el cliente (null = cliente antiguo)
     */
    public static void verificar(Long versionActual, Long versionEnviada) {
        if (versionEnviada == null) {
            // Cliente sin versión: no se compara, pero @Version sigue protegiendo
            // la fila frente a escrituras simultáneas.
            return;
        }
        if (!versionEnviada.equals(versionActual)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, MENSAJE_CONFLICTO);
        }
    }
}
