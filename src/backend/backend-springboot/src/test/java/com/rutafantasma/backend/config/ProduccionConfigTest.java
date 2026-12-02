package com.rutafantasma.backend.config;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatIllegalStateException;

import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

/** Comprobaciones de arranque en producción (PS-84). */
class ProduccionConfigTest {

    private static final String CLAVE = "una-clave-propia-de-mas-de-treinta-y-dos-caracteres";
    private static final String URL = "jdbc:mysql://servidor:4000/ruta_fantasma?sslMode=VERIFY_IDENTITY";

    @Test
    void arrancaConClavePropiaYConexionCifrada() {
        assertThatCode(() -> ProduccionConfig.comprobar(CLAVE, URL)).doesNotThrowAnyException();
        assertThatCode(() -> ProduccionConfig.comprobar(CLAVE, URL.replace("VERIFY_IDENTITY", "REQUIRED")))
                .doesNotThrowAnyException();
    }

    @Test
    void noArrancaConLaClaveDeDesarrollo() {
        assertThatIllegalStateException()
                .isThrownBy(() -> ProduccionConfig.comprobar("clave-de-desarrollo-ruta-fantasma-cambiar-en-produccion", URL))
                .withMessageContaining("JWT_SECRETO");
    }

    @Test
    void noArrancaSiLaBaseDeDatosNoVaCifrada() {
        assertThatIllegalStateException()
                .isThrownBy(() -> ProduccionConfig.comprobar(CLAVE, "jdbc:mysql://servidor:4000/ruta_fantasma"))
                .withMessageContaining("MYSQL_URL");
        assertThatIllegalStateException()
                .isThrownBy(() -> ProduccionConfig.comprobar(CLAVE, URL.replace("VERIFY_IDENTITY", "DISABLED")));
    }

    @Test
    void noArrancaSiFaltaAlgunaVariable() {
        MockEnvironment entorno = new MockEnvironment()
                .withProperty("MYSQL_URL", URL)
                .withProperty("MYSQL_USER", "usuario")
                .withProperty("MYSQL_PASSWORD", "secreta")
                .withProperty("JWT_SECRETO", CLAVE);
        assertThatCode(() -> ProduccionConfig.comprobar(entorno)).doesNotThrowAnyException();

        entorno.setProperty("MYSQL_PASSWORD", " ");
        assertThatIllegalStateException().isThrownBy(() -> ProduccionConfig.comprobar(entorno))
                .withMessage("Falta la variable de entorno MYSQL_PASSWORD");
    }
}
