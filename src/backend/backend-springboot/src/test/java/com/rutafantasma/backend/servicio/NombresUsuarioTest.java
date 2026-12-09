package com.rutafantasma.backend.servicio;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

/** Pruebas de cómo se forman los nombres de usuario (PS-93) */
class NombresUsuarioTest {

    @Test
    void quitaTildesEspaciosYSimbolos() {
        assertThat(NombresUsuario.base("Asier García")).isEqualTo("asiergarcia");
        assertThat(NombresUsuario.base("Ñoño O'Brien")).isEqualTo("nonoobrien");
    }

    @Test
    void recortaLosNombresLargosYTieneUnoPorDefecto() {
        assertThat(NombresUsuario.base("Maximiliano Fernández")).hasSize(13);
        assertThat(NombresUsuario.base("¡¿?!")).isEqualTo("corredor");
        assertThat(NombresUsuario.base(null)).isEqualTo("corredor");
    }

    @Test
    void normalizarQuitaLaArrobaYPasaAMinusculas() {
        assertThat(NombresUsuario.normalizar("  @Asier_12 ")).isEqualTo("asier_12");
    }
}
