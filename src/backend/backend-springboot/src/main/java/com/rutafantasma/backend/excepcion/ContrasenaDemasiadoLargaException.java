package com.rutafantasma.backend.excepcion;

/** Se lanza si la contraseña ocupa más de los 72 bytes que admite BCrypt. GlobalExceptionHandler la convierte en un 400. */
public class ContrasenaDemasiadoLargaException extends RuntimeException {

    public ContrasenaDemasiadoLargaException() {
        super("La contraseña es demasiado larga: usa menos tildes, eñes o emojis");
    }
}
