package com.rutafantasma.backend.excepcion;

/** Ese nombre de usuario ya lo tiene otro corredor (PS-93): responde 409 */
public class NombreUsuarioRepetidoException extends RuntimeException {

    public NombreUsuarioRepetidoException() {
        super("Ese nombre de usuario ya lo usa otro corredor");
    }
}
