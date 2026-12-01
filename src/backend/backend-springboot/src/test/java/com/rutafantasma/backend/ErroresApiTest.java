package com.rutafantasma.backend;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Map;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.rutafantasma.backend.excepcion.GlobalExceptionHandler;
import com.rutafantasma.backend.repositorio.CarreraRepository;
import com.rutafantasma.backend.repositorio.RutaRepository;
import com.rutafantasma.backend.repositorio.UsuarioRepository;

/** Errores de la API corregidos en la PS-85: cada prueba reproduce uno. */
@SpringBootTest
@AutoConfigureMockMvc
class ErroresApiTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper json;

    @Autowired
    private CarreraRepository carreras;

    @Autowired
    private RutaRepository rutas;

    @Autowired
    private UsuarioRepository usuarios;

    private String token;

    @BeforeEach
    void preparar() throws Exception {
        limpiar();
        token = json.readTree(registrar("ana@correo.com", "secreta1").andReturn().getResponse().getContentAsString())
                .get("token").asText();
    }

    @AfterEach
    void limpiar() {
        carreras.deleteAll();
        rutas.deleteAll();
        usuarios.deleteAll();
    }

    private ResultActions enviar(String ruta, String cuerpo) throws Exception {
        return mvc.perform(post(ruta).header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content(cuerpo));
    }

    private ResultActions pedir(String ruta) throws Exception {
        return mvc.perform(get(ruta).header("Authorization", "Bearer " + token));
    }

    private ResultActions registrar(String email, String password) throws Exception {
        return mvc.perform(post("/api/auth/registro").contentType(MediaType.APPLICATION_JSON)
                .content("{\"nombre\":\"Ana\",\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"));
    }

    /** Recorrido recto de `grados` de latitud (0.01 son unos 1,1 km) */
    private static String puntos(String grados, long segundos) {
        return """
                "puntos":[{"latitud":0.0,"longitud":-3.7,"tiempoSegundos":0},
                          {"latitud":%s,"longitud":-3.7,"tiempoSegundos":%d}]""".formatted(grados, segundos);
    }

    private ResultActions crearRuta(long segundos) throws Exception {
        return enviar("/api/rutas", "{\"nombre\":\"Recta\"," + puntos("0.01", segundos) + "}");
    }

    private String idRutaNueva() throws Exception {
        return json.readTree(crearRuta(300).andReturn().getResponse().getContentAsString()).get("id").asText();
    }

    @Test
    void losErroresDeSpringLleganEnEspanolYConSuCodigo() throws Exception {
        pedir("/api/noexiste").andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("Esa dirección no existe"));
        mvc.perform(put("/api/rutas").header("Authorization", "Bearer " + token))
                .andExpect(status().isMethodNotAllowed())
                .andExpect(header().exists("Allow"))
                .andExpect(jsonPath("$.error").value("Esa dirección no admite este tipo de petición"));
        mvc.perform(post("/api/rutas").header("Authorization", "Bearer " + token)
                .contentType(MediaType.TEXT_PLAIN).content("hola"))
                .andExpect(status().isUnsupportedMediaType())
                .andExpect(jsonPath("$.error").value("Los datos tienen que enviarse en formato JSON"));
    }

    @Test
    void unTextoDondeVaUnNumeroDevuelve400ConMensaje() throws Exception {
        pedir("/api/rutas/abc").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("El valor de \"id\" no es válido"));
        pedir("/api/estadisticas?semanas=muchas").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("El valor de \"semanas\" no es válido"));
    }

    @Test
    void unErrorInesperadoNoRevelaDetallesInternos() {
        ResponseEntity<Map<String, String>> respuesta = new GlobalExceptionHandler()
                .otros(new IllegalStateException("tabla usuario"));
        assertThat(respuesta.getStatusCode().value()).isEqualTo(500);
        assertThat(respuesta.getBody().get("error")).doesNotContain("usuario");
    }

    @Test
    void siLaBaseDeDatosRechazaUnDuplicadoDa409YNo500() {
        ResponseEntity<Map<String, String>> respuesta = new GlobalExceptionHandler()
                .datosEnConflicto(new DataIntegrityViolationException("uk_amistad_pareja"));
        assertThat(respuesta.getStatusCode().value()).isEqualTo(409);
        assertThat(respuesta.getBody().get("error")).doesNotContain("uk_amistad");
    }

    @Test
    void unaContrasenaDeMasDe72BytesDa400YNo500() throws Exception {
        registrar("larga@correo.com", "ñ".repeat(37)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").exists());
        registrar("justa@correo.com", "ñ".repeat(36)).andExpect(status().isCreated());
    }

    @Test
    void elTokenDeUnaCuentaBorradaDejaDeValer() throws Exception {
        usuarios.deleteAll();
        pedir("/api/rutas").andExpect(status().isUnauthorized());
        crearRuta(300).andExpect(status().isUnauthorized());
    }

    @Test
    void unPuntoVacioSeExplicaEnEspanol() throws Exception {
        enviar("/api/rutas", "{\"nombre\":\"Recta\",\"puntos\":[null,null]}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$['puntos[0]']").value("El punto no puede estar vacío"));
    }

    @Test
    void noSeAceptanRutasNiCarrerasDeCeroSegundos() throws Exception {
        crearRuta(0).andExpect(status().isBadRequest());
        enviar("/api/rutas/" + idRutaNueva() + "/carreras", "{" + puntos("0.01", 0) + "}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("El tiempo total tiene que ser mayor que 0"));
    }

    @Test
    void unaCarreraAMediasNoCuentaParaElRecord() throws Exception {
        String id = idRutaNueva();
        enviar("/api/rutas/" + id + "/carreras", "{" + puntos("0.0001", 4) + "}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("La carrera no está completa: no se ha recorrido toda la ruta"));
        // El reloj da la meta por alcanzada un poco antes: con el 90 % sí cuenta
        enviar("/api/rutas/" + id + "/carreras", "{" + puntos("0.009", 250) + "}").andExpect(status().isCreated());
        pedir("/api/rutas/" + id + "/ranking").andExpect(jsonPath("$.entradas[0].tiempoTotalSegundos").value(250));
    }
}
