package com.rutafantasma.backend.servicio;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import org.junit.jupiter.api.Test;

import com.rutafantasma.backend.excepcion.DemasiadosIntentosException;

/** Pruebas del límite de intentos de inicio de sesión (PS-85), con un reloj que se puede mover */
class LimiteIntentosLoginTest {

    /** Reloj de prueba: empieza a una hora fija y se adelanta a mano */
    private static final class RelojPrueba extends Clock {
        private Instant ahora = Instant.parse("2026-12-09T10:00:00Z");

        void adelantar(Duration tiempo) {
            ahora = ahora.plus(tiempo);
        }

        @Override
        public Instant instant() {
            return ahora;
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zona) {
            return this;
        }
    }

    private final RelojPrueba reloj = new RelojPrueba();
    private final LimiteIntentosLogin limite = new LimiteIntentosLogin(reloj);

    private void fallar(String email, int veces) {
        for (int i = 0; i < veces; i++) {
            limite.fallo(email);
        }
    }

    @Test
    void permiteHastaCuatroFallosSinBloquear() {
        fallar("ana@correo.com", LimiteIntentosLogin.MAX_FALLOS - 1);
        assertThatCode(() -> limite.comprobar("ana@correo.com")).doesNotThrowAnyException();
    }

    @Test
    void alQuintoFalloBloqueaQuinceMinutos() {
        fallar("ana@correo.com", LimiteIntentosLogin.MAX_FALLOS);
        assertThatThrownBy(() -> limite.comprobar("ana@correo.com"))
                .isInstanceOf(DemasiadosIntentosException.class)
                .hasMessage("Demasiados intentos fallidos. Vuelve a intentarlo dentro de 15 minutos.");

        reloj.adelantar(Duration.ofMinutes(14).plusSeconds(30));
        assertThatThrownBy(() -> limite.comprobar("ana@correo.com"))
                .hasMessage("Demasiados intentos fallidos. Vuelve a intentarlo dentro de 1 minuto.");

        reloj.adelantar(Duration.ofSeconds(30));
        assertThatCode(() -> limite.comprobar("ana@correo.com")).doesNotThrowAnyException();
    }

    @Test
    void elBloqueoEsPorEmailSinImportarMayusculasNiEspacios() {
        fallar("Ana@Correo.com ", LimiteIntentosLogin.MAX_FALLOS);
        assertThatThrownBy(() -> limite.comprobar("ana@correo.com"))
                .isInstanceOf(DemasiadosIntentosException.class);
        assertThatCode(() -> limite.comprobar("luis@correo.com")).doesNotThrowAnyException();
    }

    @Test
    void unInicioCorrectoOlvidaLosFallos() {
        fallar("ana@correo.com", LimiteIntentosLogin.MAX_FALLOS - 1);
        limite.exito("ana@correo.com");
        fallar("ana@correo.com", LimiteIntentosLogin.MAX_FALLOS - 1);
        assertThatCode(() -> limite.comprobar("ana@correo.com")).doesNotThrowAnyException();
    }
}
