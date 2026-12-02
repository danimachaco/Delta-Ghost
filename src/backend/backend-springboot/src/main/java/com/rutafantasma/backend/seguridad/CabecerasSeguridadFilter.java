package com.rutafantasma.backend.seguridad;

import java.io.IOException;

import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/**
 * Añade cabeceras de seguridad a todas las respuestas (PS-84).
 * No rechaza las peticiones HTTP: Render ya redirige a HTTPS las de fuera, y su comprobación
 * de salud llama al contenedor por HTTP desde dentro.
 */
@Component
public class CabecerasSeguridadFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(HttpServletRequest peticion, HttpServletResponse respuesta, FilterChain cadena)
            throws ServletException, IOException {
        // HSTS: el navegador usará siempre HTTPS con esta API durante un año. Solo vale si la petición es segura
        if (peticion.isSecure()) {
            respuesta.setHeader("Strict-Transport-Security", "max-age=31536000");
        }
        respuesta.setHeader("X-Content-Type-Options", "nosniff");
        respuesta.setHeader("Referrer-Policy", "no-referrer");
        // Son datos personales (rutas, amigos, tokens): que no se guarden en ninguna caché
        respuesta.setHeader("Cache-Control", "no-store");
        cadena.doFilter(peticion, respuesta);
    }
}
