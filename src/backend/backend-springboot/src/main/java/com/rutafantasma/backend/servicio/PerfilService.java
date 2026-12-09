package com.rutafantasma.backend.servicio;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.rutafantasma.backend.dto.PerfilRequest;
import com.rutafantasma.backend.dto.PerfilResponse;
import com.rutafantasma.backend.excepcion.NombreUsuarioRepetidoException;
import com.rutafantasma.backend.excepcion.UsuarioNoEncontradoException;
import com.rutafantasma.backend.modelo.Usuario;
import com.rutafantasma.backend.repositorio.UsuarioRepository;

/** Perfil del corredor (PS-93): leerlo y cambiar nombre, usuario, peso, altura, frase y foto. */
@Service
public class PerfilService {

    private final UsuarioRepository usuarios;
    private final NombresUsuario nombres;

    public PerfilService(UsuarioRepository usuarios, NombresUsuario nombres) {
        this.usuarios = usuarios;
        this.nombres = nombres;
    }

    /** Tu perfil. Si la cuenta es antigua y no tiene nombre de usuario, se le asigna uno ahora. */
    @Transactional
    public PerfilResponse obtener(Long usuarioId) {
        Usuario usuario = buscar(usuarioId);
        nombres.asegurar(usuario);
        return PerfilResponse.de(usuario);
    }

    @Transactional
    public PerfilResponse actualizar(Long usuarioId, PerfilRequest peticion) {
        Usuario usuario = buscar(usuarioId);
        String username = NombresUsuario.normalizar(peticion.username());
        boolean cambia = !username.equalsIgnoreCase(usuario.getUsername() == null ? "" : usuario.getUsername());
        if (cambia && usuarios.existsByUsernameIgnoreCase(username)) {
            throw new NombreUsuarioRepetidoException();
        }
        usuario.setUsername(username);
        usuario.setNombre(peticion.nombre().trim());
        usuario.setPesoKg(peticion.pesoKg());
        usuario.setAlturaCm(peticion.alturaCm());
        usuario.setLema(vacioANull(peticion.lema()));
        usuario.setFoto(vacioANull(peticion.foto()));
        return PerfilResponse.de(usuario);
    }

    private Usuario buscar(Long usuarioId) {
        return usuarios.findById(usuarioId)
                .orElseThrow(() -> new UsuarioNoEncontradoException("Tu cuenta ya no existe"));
    }

    private static String vacioANull(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }
}
