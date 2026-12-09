package com.rutafantasma.backend.servicio;

import java.text.Normalizer;
import java.util.Locale;
import java.util.concurrent.ThreadLocalRandom;

import org.springframework.stereotype.Component;

import com.rutafantasma.backend.modelo.Usuario;
import com.rutafantasma.backend.repositorio.UsuarioRepository;

/**
 * Genera nombres de usuario únicos a partir del nombre (PS-93): "Asier García" → "asiergarcia_4821".
 * Se usan para que los amigos te encuentren sin saber tu email (PS-95).
 */
@Component
public class NombresUsuario {

    /** Letras, números, punto y guion bajo; entre 3 y 20 caracteres */
    public static final String PATRON = "^[a-z0-9_.]{3,20}$";

    private final UsuarioRepository usuarios;

    public NombresUsuario(UsuarioRepository usuarios) {
        this.usuarios = usuarios;
    }

    /** Un nombre de usuario libre basado en el nombre de la persona */
    public String generar(String nombre) {
        String base = base(nombre);
        for (int intento = 0; intento < 50; intento++) {
            String candidato = base + "_" + ThreadLocalRandom.current().nextInt(1000, 10000);
            if (!usuarios.existsByUsernameIgnoreCase(candidato)) {
                return candidato;
            }
        }
        // Prácticamente imposible: 50 números ocupados seguidos. Se alarga con más cifras.
        return base + "_" + ThreadLocalRandom.current().nextInt(100000, 1000000);
    }

    /** Si el usuario aún no tiene nombre de usuario (cuentas antiguas), se le pone uno */
    public void asegurar(Usuario usuario) {
        if (usuario.getUsername() == null || usuario.getUsername().isBlank()) {
            usuario.setUsername(generar(usuario.getNombre()));
        }
    }

    /** Nombre en minúsculas, sin tildes ni espacios, de 1 a 13 caracteres ("corredor" si no queda nada) */
    static String base(String nombre) {
        String sinTildes = Normalizer.normalize(nombre == null ? "" : nombre, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "");
        String limpio = sinTildes.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "");
        if (limpio.isEmpty()) {
            return "corredor";
        }
        return limpio.length() > 13 ? limpio.substring(0, 13) : limpio;
    }

    /** Pasa a minúsculas y quita espacios y la @ inicial: "@Asier_12 " → "asier_12" */
    public static String normalizar(String username) {
        String texto = username.trim().toLowerCase(Locale.ROOT);
        return texto.startsWith("@") ? texto.substring(1) : texto;
    }
}
