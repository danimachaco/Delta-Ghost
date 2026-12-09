package com.rutafantasma.backend.excepcion;

/** Demasiadas contraseñas incorrectas seguidas para un email (PS-85): responde 429 */
public class DemasiadosIntentosException extends RuntimeException {

    public DemasiadosIntentosException(long minutos) {
        super("Demasiados intentos fallidos. Vuelve a intentarlo dentro de " + minutos
                + (minutos == 1 ? " minuto." : " minutos."));
    }
}
