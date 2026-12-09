package com.rutafantasma.backend.servicio;

import java.nio.charset.StandardCharsets;
import java.util.Locale;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.rutafantasma.backend.dto.AuthResponse;
import com.rutafantasma.backend.dto.LoginRequest;
import com.rutafantasma.backend.dto.RegistroRequest;
import com.rutafantasma.backend.dto.UsuarioResponse;
import com.rutafantasma.backend.excepcion.ContrasenaDemasiadoLargaException;
import com.rutafantasma.backend.excepcion.CredencialesIncorrectasException;
import com.rutafantasma.backend.excepcion.EmailYaRegistradoException;
import com.rutafantasma.backend.modelo.Usuario;
import com.rutafantasma.backend.repositorio.UsuarioRepository;

/** Lógica de registro e inicio de sesión. */
@Service
public class AuthService {

    private final UsuarioRepository usuarios;
    private final PasswordEncoder cifrador;
    private final TokenService tokens;
    private final LimiteIntentosLogin limite;
    private final NombresUsuario nombres;

    public AuthService(UsuarioRepository usuarios, PasswordEncoder cifrador, TokenService tokens,
            LimiteIntentosLogin limite, NombresUsuario nombres) {
        this.usuarios = usuarios;
        this.cifrador = cifrador;
        this.tokens = tokens;
        this.limite = limite;
        this.nombres = nombres;
    }

    @Transactional
    public AuthResponse registrar(RegistroRequest peticion) {
        String email = normalizar(peticion.email());
        if (usuarios.existsByEmailIgnoreCase(email)) {
            throw new EmailYaRegistradoException();
        }
        // BCrypt solo admite 72 bytes, y letras como la ñ o los emojis ocupan más de uno (PS-85)
        if (peticion.password().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ContrasenaDemasiadoLargaException();
        }
        // Se guarda el hash, nunca la contraseña tal cual
        Usuario nuevo = new Usuario(peticion.nombre().trim(), email, cifrador.encode(peticion.password()));
        // PS-93: nombre de usuario único para que los amigos te encuentren sin tu email
        nuevo.setUsername(nombres.generar(nuevo.getNombre()));
        return respuesta(usuarios.save(nuevo));
    }

    @Transactional(readOnly = true)
    public AuthResponse iniciarSesion(LoginRequest peticion) {
        String email = normalizar(peticion.email());
        // PS-85: tras varias contraseñas incorrectas seguidas, el email queda bloqueado un rato
        limite.comprobar(email);
        // Mismo error si no existe el email o si la contraseña falla: así no se revela qué emails están registrados
        Usuario usuario = usuarios.findByEmailIgnoreCase(email)
                .filter(u -> cifrador.matches(peticion.password(), u.getPasswordHash()))
                .orElse(null);
        if (usuario == null) {
            limite.fallo(email);
            throw new CredencialesIncorrectasException();
        }
        limite.exito(email);
        return respuesta(usuario);
    }

    private AuthResponse respuesta(Usuario usuario) {
        return new AuthResponse(tokens.generar(usuario), UsuarioResponse.de(usuario));
    }

    private static String normalizar(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
