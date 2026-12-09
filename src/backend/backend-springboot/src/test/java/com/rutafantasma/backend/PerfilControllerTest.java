package com.rutafantasma.backend;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.rutafantasma.backend.modelo.Usuario;
import com.rutafantasma.backend.repositorio.AmistadRepository;
import com.rutafantasma.backend.repositorio.UsuarioRepository;

/** Pruebas del perfil: GET y PUT /api/perfil (PS-93). */
@SpringBootTest
@AutoConfigureMockMvc
class PerfilControllerTest {

    /** Una imagen PNG de 1×1 píxel como data URL */
    private static final String FOTO =
            "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper json;

    @Autowired
    private UsuarioRepository usuarios;

    @Autowired
    private AmistadRepository amistades;

    private String tokenAna;

    @BeforeEach
    void preparar() throws Exception {
        limpiar();
        tokenAna = registrar("Ana Pérez", "ana@correo.com");
    }

    @AfterEach
    void limpiar() {
        amistades.deleteAll();
        usuarios.deleteAll();
    }

    private String registrar(String nombre, String email) throws Exception {
        String cuerpo = mvc.perform(post("/api/auth/registro").contentType(MediaType.APPLICATION_JSON)
                .content("{\"nombre\":\"" + nombre + "\",\"email\":\"" + email + "\",\"password\":\"secreta1\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return json.readTree(cuerpo).get("token").asText();
    }

    private ResultActions guardar(String token, String cuerpo) throws Exception {
        return mvc.perform(put("/api/perfil").header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content(cuerpo));
    }

    @Test
    void alRegistrarseRecibeUnNombreDeUsuarioBasadoEnSuNombre() throws Exception {
        mvc.perform(get("/api/perfil").header("Authorization", "Bearer " + tokenAna))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Ana Pérez"))
                .andExpect(jsonPath("$.email").value("ana@correo.com"))
                .andExpect(jsonPath("$.username").value(org.hamcrest.Matchers.matchesPattern("anaperez_\\d{4}")))
                .andExpect(jsonPath("$.password").doesNotExist())
                .andExpect(jsonPath("$.passwordHash").doesNotExist());
    }

    @Test
    void unaCuentaAntiguaSinNombreDeUsuarioRecibeUnoAlAbrirElPerfil() throws Exception {
        Usuario ana = usuarios.findByEmailIgnoreCase("ana@correo.com").orElseThrow();
        ana.setUsername(null);
        usuarios.save(ana);
        mvc.perform(get("/api/perfil").header("Authorization", "Bearer " + tokenAna))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").isString());
    }

    @Test
    void guardaPesoAlturaFraseYFoto() throws Exception {
        guardar(tokenAna, "{\"nombre\":\"Ana\",\"username\":\"@Ana_Runner\",\"pesoKg\":58.5,\"alturaCm\":165,"
                + "\"lema\":\"  Cada día un poco más  \",\"foto\":\"" + FOTO + "\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Ana"))
                .andExpect(jsonPath("$.username").value("ana_runner"))
                .andExpect(jsonPath("$.pesoKg").value(58.5))
                .andExpect(jsonPath("$.alturaCm").value(165))
                .andExpect(jsonPath("$.lema").value("Cada día un poco más"))
                .andExpect(jsonPath("$.foto").value(FOTO));

        // Lo guardado se lee después, y sin foto se borra
        guardar(tokenAna, "{\"nombre\":\"Ana\",\"username\":\"ana_runner\",\"foto\":null}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.foto").doesNotExist())
                .andExpect(jsonPath("$.pesoKg").doesNotExist());
    }

    @Test
    void unNombreDeUsuarioDeOtroCorredorDevuelve409() throws Exception {
        String tokenLuis = registrar("Luis", "luis@correo.com");
        guardar(tokenLuis, "{\"nombre\":\"Luis\",\"username\":\"luis\"}").andExpect(status().isOk());
        guardar(tokenAna, "{\"nombre\":\"Ana\",\"username\":\"LUIS\"}")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("Ese nombre de usuario ya lo usa otro corredor"));
        // Volver a guardar tu propio nombre de usuario no es un conflicto
        guardar(tokenLuis, "{\"nombre\":\"Luis R.\",\"username\":\"luis\"}").andExpect(status().isOk());
    }

    @Test
    void datosIncorrectosDevuelven400PorCampo() throws Exception {
        guardar(tokenAna, "{\"nombre\":\"\",\"username\":\"a b\",\"pesoKg\":5,\"alturaCm\":400,"
                + "\"foto\":\"data:text/html;base64,AAAA\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.nombre").exists())
                .andExpect(jsonPath("$.username").exists())
                .andExpect(jsonPath("$.pesoKg").exists())
                .andExpect(jsonPath("$.alturaCm").exists())
                .andExpect(jsonPath("$.foto").exists());
    }

    @Test
    void sinTokenDevuelve401() throws Exception {
        mvc.perform(get("/api/perfil")).andExpect(status().isUnauthorized());
    }
}
