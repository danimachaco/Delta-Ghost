package com.rutafantasma.backend.servicio;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Component;

import com.rutafantasma.backend.excepcion.DemasiadosIntentosException;

/**
 * Límite de intentos de inicio de sesión (PS-85): después de {@link #MAX_FALLOS} contraseñas
 * incorrectas seguidas para el mismo email, ese email no puede intentarlo durante {@link #BLOQUEO}.
 * Así nadie puede probar contraseñas sin parar hasta acertar (ataque de "fuerza bruta").
 *
 * Se guarda en memoria: en el plan gratis de Render hay un solo servidor y, si se reinicia,
 * empezar de cero no es un problema. Un inicio de sesión correcto borra los fallos.
 */
@Component
public class LimiteIntentosLogin {

    /** Contraseñas incorrectas seguidas que se permiten antes de bloquear */
    public static final int MAX_FALLOS = 5;

    /** Tiempo que dura el bloqueo */
    public static final Duration BLOQUEO = Duration.ofMinutes(15);

    private record Intentos(int fallos, Instant bloqueadoHasta) {
    }

    private final Map<String, Intentos> porEmail = new ConcurrentHashMap<>();
    private final Clock reloj;

    public LimiteIntentosLogin() {
        this(Clock.systemUTC());
    }

    /** Con un reloj propio para poder probar el paso del tiempo */
    LimiteIntentosLogin(Clock reloj) {
        this.reloj = reloj;
    }

    /** Lanza {@link DemasiadosIntentosException} si ese email está bloqueado ahora mismo */
    public void comprobar(String email) {
        Intentos intentos = porEmail.get(clave(email));
        if (intentos == null || intentos.bloqueadoHasta() == null) {
            return;
        }
        Instant ahora = reloj.instant();
        if (ahora.isBefore(intentos.bloqueadoHasta())) {
            long segundos = Duration.between(ahora, intentos.bloqueadoHasta()).toSeconds();
            throw new DemasiadosIntentosException((segundos + 59) / 60);
        }
        // El bloqueo ya ha pasado: se vuelve a empezar
        porEmail.remove(clave(email));
    }

    /** Apunta una contraseña incorrecta; al llegar a {@link #MAX_FALLOS} se bloquea el email */
    public void fallo(String email) {
        porEmail.compute(clave(email), (k, anterior) -> {
            int fallos = (anterior == null ? 0 : anterior.fallos()) + 1;
            Instant hasta = fallos >= MAX_FALLOS ? reloj.instant().plus(BLOQUEO) : null;
            return new Intentos(fallos, hasta);
        });
    }

    /** Un inicio de sesión correcto olvida los fallos anteriores */
    public void exito(String email) {
        porEmail.remove(clave(email));
    }

    /** Lo deja todo como al principio (para las pruebas) */
    public void limpiar() {
        porEmail.clear();
    }

    private static String clave(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }
}
