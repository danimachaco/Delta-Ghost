package com.rutafantasma.backend.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;

/** Datos para enviar una solicitud de amistad: POST /api/amigos/solicitudes */
public record SolicitudAmistadRequest(
        @Email(message = "El email no tiene un formato válido") String email,
        /** PS-95: nombre de usuario ("asier_12" o "@asier_12"), "#ID" o email */
        @Size(max = 100, message = "El usuario no puede tener más de 100 caracteres") String usuario) {

    /** Lo que ha escrito la persona: el campo nuevo `usuario` o, si no viene, el `email` de antes */
    public String identificador() {
        return usuario != null && !usuario.isBlank() ? usuario : email;
    }
}
