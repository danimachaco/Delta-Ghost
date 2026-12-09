package com.rutafantasma.backend;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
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

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.rutafantasma.backend.repositorio.AmistadRepository;
import com.rutafantasma.backend.repositorio.CarreraRepository;
import com.rutafantasma.backend.repositorio.RutaRepository;
import com.rutafantasma.backend.repositorio.UsuarioRepository;

/**
 * Pruebas de GET /api/rutas/amigos (PS-101): las rutas de tus amigos para correrlas, con su autor.
 */
@SpringBootTest
@AutoConfigureMockMvc
class RutasDeAmigosControllerTest {

    /** Ruta de Ana grabada en 260 s */
    private static final String RUTA = """
            {"nombre":"Parque del Retiro","puntos":[
              {"latitud":40.4153,"longitud":-3.6845,"tiempoSegundos":0},
              {"latitud":40.4170,"longitud":-3.6858,"tiempoSegundos":85},
              {"latitud":40.4188,"longitud":-3.6872,"tiempoSegundos":172},
              {"latitud":40.4200,"longitud":-3.6890,"tiempoSegundos":260}]}
            """;

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper json;

    @Autowired
    private AmistadRepository amistades;

    @Autowired
    private CarreraRepository carreras;

    @Autowired
    private RutaRepository rutas;

    @Autowired
    private UsuarioRepository usuarios;

    private JsonNode ana;
    private JsonNode luis;
    private JsonNode eva;
    private String rutaId;

    /** Ana tiene la ruta y es amiga de Luis; Eva todavía no es amiga de nadie */
    @BeforeEach
    void preparar() throws Exception {
        limpiar();
        ana = registrar("Ana", "ana@correo.com");
        luis = registrar("Luis", "luis@correo.com");
        eva = registrar("Eva", "eva@correo.com");
        hacerAmigos(ana, luis);

        String respuesta = mvc.perform(post("/api/rutas").header("Authorization", "Bearer " + token(ana))
                .contentType(MediaType.APPLICATION_JSON).content(RUTA))
                .andReturn().getResponse().getContentAsString();
        rutaId = json.readTree(respuesta).get("id").asText();
    }

    /** Se borra en orden por las claves foráneas */
    @AfterEach
    void limpiar() {
        carreras.deleteAll();
        rutas.deleteAll();
        amistades.deleteAll();
        usuarios.deleteAll();
    }

    /** Registra un usuario y devuelve la respuesta { token, usuario } */
    private JsonNode registrar(String nombre, String email) throws Exception {
        String cuerpo = mvc.perform(post("/api/auth/registro").contentType(MediaType.APPLICATION_JSON)
                .content("{\"nombre\":\"" + nombre + "\",\"email\":\"" + email + "\",\"password\":\"secreta1\"}"))
                .andReturn().getResponse().getContentAsString();
        return json.readTree(cuerpo);
    }

    private static String token(JsonNode quien) {
        return quien.get("token").asText();
    }

    private void hacerAmigos(JsonNode uno, JsonNode otro) throws Exception {
        String solicitud = mvc.perform(post("/api/amigos/solicitudes").header("Authorization", "Bearer " + token(uno))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + otro.get("usuario").get("email").asText() + "\"}"))
                .andReturn().getResponse().getContentAsString();
        mvc.perform(post("/api/amigos/solicitudes/" + json.readTree(solicitud).get("id").asText() + "/aceptar")
                .header("Authorization", "Bearer " + token(otro)));
    }

    @Test
    void unAmigoVeLasRutasDeSusAmigosConSuAutor() throws Exception {
        mvc.perform(get("/api/rutas/amigos").header("Authorization", "Bearer " + token(luis)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(rutaId))
                .andExpect(jsonPath("$[0].nombre").value("Parque del Retiro"))
                .andExpect(jsonPath("$[0].autor.nombre").value("Ana"))
                .andExpect(jsonPath("$[0].autor.email").doesNotExist())
                .andExpect(jsonPath("$[0].puntos.length()").value(4));
    }

    @Test
    void sinAmigosNoHayRutasYLasTuyasNoSalen() throws Exception {
        // Eva no es amiga de nadie; Ana es amiga de Luis, que no tiene rutas (la suya no sale aquí)
        mvc.perform(get("/api/rutas/amigos").header("Authorization", "Bearer " + token(eva)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
        mvc.perform(get("/api/rutas/amigos").header("Authorization", "Bearer " + token(ana)))
                .andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void tusRutasTambienDicenQuienLasCreo() throws Exception {
        mvc.perform(get("/api/rutas").header("Authorization", "Bearer " + token(ana)))
                .andExpect(jsonPath("$[0].autor.nombre").value("Ana"));
    }

    @Test
    void sinTokenDevuelve401() throws Exception {
        mvc.perform(get("/api/rutas/amigos")).andExpect(status().isUnauthorized());
    }
}
