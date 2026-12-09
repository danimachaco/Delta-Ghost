package com.rutafantasma.backend.dto;

import java.time.LocalDateTime;

import com.rutafantasma.backend.modelo.Usuario;

/** Perfil completo del usuario que llama: GET y PUT /api/perfil (PS-93). Nunca lleva la contraseña. */
public record PerfilResponse(
        String id,
        String nombre,
        String email,
        String username,
        Double pesoKg,
        Integer alturaCm,
        String lema,
        String foto,
        LocalDateTime fechaRegistro) {

    public static PerfilResponse de(Usuario u) {
        return new PerfilResponse(String.valueOf(u.getId()), u.getNombre(), u.getEmail(), u.getUsername(),
                u.getPesoKg(), u.getAlturaCm(), u.getLema(), u.getFoto(), u.getFechaRegistro());
    }
}
