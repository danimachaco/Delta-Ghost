package com.rutafantasma.backend.controlador;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.rutafantasma.backend.dto.PerfilRequest;
import com.rutafantasma.backend.dto.PerfilResponse;
import com.rutafantasma.backend.seguridad.TokenInterceptor;
import com.rutafantasma.backend.servicio.PerfilService;

import jakarta.validation.Valid;

/** API del perfil del usuario de la sesión: GET y PUT /api/perfil (PS-93). Necesita token. */
@RestController
@RequestMapping("/api/perfil")
public class PerfilController {

    private final PerfilService servicio;

    public PerfilController(PerfilService servicio) {
        this.servicio = servicio;
    }

    @GetMapping
    public PerfilResponse obtener(@RequestAttribute(TokenInterceptor.USUARIO_ID) Long usuarioId) {
        return servicio.obtener(usuarioId);
    }

    @PutMapping
    public PerfilResponse actualizar(@RequestAttribute(TokenInterceptor.USUARIO_ID) Long usuarioId,
            @Valid @RequestBody PerfilRequest peticion) {
        return servicio.actualizar(usuarioId, peticion);
    }
}
