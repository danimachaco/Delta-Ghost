package com.rutafantasma.backend;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.sql.SQLException;
import java.util.Map;

import javax.sql.DataSource;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.ResponseEntity;
import org.springframework.test.web.servlet.MockMvc;

import com.rutafantasma.backend.controlador.SaludController;

/** GET /api/salud responde sin token: es lo que comprueba Render para saber si el backend funciona. */
@SpringBootTest
@AutoConfigureMockMvc
class SaludControllerTest {

    @Autowired
    private MockMvc mvc;

    @Test
    void respondeOkSinNecesitarToken() throws Exception {
        mvc.perform(get("/api/salud"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("ok"));
    }

    @Test
    void compruebaQueLaBaseDeDatosResponde() throws Exception {
        mvc.perform(get("/api/salud/bd"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("ok"));
    }

    @Test
    void siLaBaseDeDatosNoRespondeDevuelve503SinDetalles() throws Exception {
        DataSource caida = mock(DataSource.class);
        when(caida.getConnection()).thenThrow(new SQLException("detalle interno"));
        ResponseEntity<Map<String, String>> respuesta = new SaludController(caida).saludBaseDeDatos();
        assertThat(respuesta.getStatusCode().value()).isEqualTo(503);
        assertThat(respuesta.getBody()).containsEntry("error", "La base de datos no responde");
    }
}
