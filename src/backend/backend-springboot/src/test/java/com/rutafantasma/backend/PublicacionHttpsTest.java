package com.rutafantasma.backend;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.boot.test.web.server.LocalServerPort;

/**
 * Arranca el servidor de verdad como en Render, detrás de un proxy HTTPS (PS-84).
 * Se usa Tomcat y no MockMvc porque es Tomcat quien lee X-Forwarded-Proto.
 */
@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT, properties = "server.forward-headers-strategy=native")
class PublicacionHttpsTest {

    @LocalServerPort
    private int puerto;

    private HttpResponse<String> pedir(String ruta, String... cabeceras) throws Exception {
        HttpRequest.Builder peticion = HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + puerto + ruta));
        if (cabeceras.length > 0) {
            peticion.headers(cabeceras);
        }
        return HttpClient.newHttpClient().send(peticion.build(), HttpResponse.BodyHandlers.ofString());
    }

    @Test
    void porHttpsActivaHsts() throws Exception {
        assertThat(pedir("/api/salud", "X-Forwarded-Proto", "https").headers().firstValue("Strict-Transport-Security"))
                .contains("max-age=31536000");
    }

    @Test
    void laComprobacionInternaPorHttpSigueFuncionandoSinHsts() throws Exception {
        HttpResponse<String> respuesta = pedir("/api/salud");
        assertThat(respuesta.statusCode()).isEqualTo(200);
        assertThat(respuesta.headers().firstValue("Strict-Transport-Security")).isEmpty();
    }

    @Test
    void lasRespuestasDeErrorTambienLlevanLasCabeceras() throws Exception {
        HttpResponse<String> respuesta = pedir("/api/rutas");
        assertThat(respuesta.statusCode()).isEqualTo(401);
        assertThat(respuesta.headers().firstValue("X-Content-Type-Options")).contains("nosniff");
        assertThat(respuesta.headers().firstValue("Cache-Control")).contains("no-store");
    }
}
