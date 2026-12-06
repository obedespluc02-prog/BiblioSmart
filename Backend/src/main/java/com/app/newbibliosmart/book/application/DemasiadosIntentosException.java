package com.app.newbibliosmart.book.application;

/**
 * Se lanza cuando un usuario supera el máximo de intentos fallidos de login.
 * El GlobalExceptionHandler la traduce a HTTP 429 con el campo "mensaje" y la
 * cabecera Retry-After, para que la app muestre el tiempo de espera.
 */
public class DemasiadosIntentosException extends RuntimeException {

    private final long minutos;

    public DemasiadosIntentosException(long minutos) {
        super("Demasiados intentos fallidos. Vuelve a intentarlo en "
                + minutos + " minuto(s).");
        this.minutos = minutos;
    }

    public long getMinutos() {
        return minutos;
    }
}
