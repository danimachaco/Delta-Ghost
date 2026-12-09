package com.rutafantasma.backend.excepcion;

import java.util.Map;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

/**
 * Convierte las excepciones en respuestas HTTP claras, con el formato que entiende el frontend:
 * { error: "mensaje" } en los errores generales y { campo: "mensaje" } en las validaciones.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger LOG = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(EmailYaRegistradoException.class)
    public ResponseEntity<Map<String, String>> emailRepetido(EmailYaRegistradoException ex) {
        return error(HttpStatus.CONFLICT, ex.getMessage());
    }

    @ExceptionHandler(CredencialesIncorrectasException.class)
    public ResponseEntity<Map<String, String>> credenciales(CredencialesIncorrectasException ex) {
        return error(HttpStatus.UNAUTHORIZED, ex.getMessage());
    }

    /** PS-85: demasiadas contraseñas incorrectas seguidas */
    @ExceptionHandler(DemasiadosIntentosException.class)
    public ResponseEntity<Map<String, String>> demasiadosIntentos(DemasiadosIntentosException ex) {
        return error(HttpStatus.TOO_MANY_REQUESTS, ex.getMessage());
    }

    /** PS-93: el nombre de usuario ya está cogido */
    @ExceptionHandler(NombreUsuarioRepetidoException.class)
    public ResponseEntity<Map<String, String>> nombreUsuarioRepetido(NombreUsuarioRepetidoException ex) {
        return error(HttpStatus.CONFLICT, ex.getMessage());
    }

    @ExceptionHandler(RutaNoEncontradaException.class)
    public ResponseEntity<Map<String, String>> rutaNoEncontrada(RutaNoEncontradaException ex) {
        return error(HttpStatus.NOT_FOUND, ex.getMessage());
    }

    @ExceptionHandler(DatosRutaIncorrectosException.class)
    public ResponseEntity<Map<String, String>> datosRuta(DatosRutaIncorrectosException ex) {
        return error(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    @ExceptionHandler({ UsuarioNoEncontradoException.class, SolicitudNoEncontradaException.class,
            SombraNoDisponibleException.class })
    public ResponseEntity<Map<String, String>> noEncontrado(RuntimeException ex) {
        return error(HttpStatus.NOT_FOUND, ex.getMessage());
    }

    @ExceptionHandler({ SolicitudAmistadIncorrectaException.class, TipoSombraIncorrectoException.class,
            ContrasenaDemasiadoLargaException.class })
    public ResponseEntity<Map<String, String>> peticionIncorrecta(RuntimeException ex) {
        return error(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    @ExceptionHandler(AmistadRepetidaException.class)
    public ResponseEntity<Map<String, String>> amistadRepetida(AmistadRepetidaException ex) {
        return error(HttpStatus.CONFLICT, ex.getMessage());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> validacion(MethodArgumentNotValidException ex) {
        Map<String, String> errores = ex.getBindingResult().getFieldErrors().stream()
                .collect(Collectors.toMap(e -> e.getField(), e -> String.valueOf(e.getDefaultMessage()), (a, b) -> a));
        return ResponseEntity.badRequest().body(errores);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, String>> jsonIncorrecto(HttpMessageNotReadableException ex) {
        return error(HttpStatus.BAD_REQUEST, "El cuerpo de la petición no es un JSON válido");
    }

    /** Un texto donde va un número: /api/rutas/abc o ?semanas=x (PS-85) */
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<Map<String, String>> tipoIncorrecto(MethodArgumentTypeMismatchException ex) {
        return error(HttpStatus.BAD_REQUEST, "El valor de \"" + ex.getName() + "\" no es válido");
    }

    /**
     * La base de datos rechaza los datos por una clave única o foránea: dos peticiones iguales a la vez
     * (doble clic al registrarse o al pedir amistad) que pasan las comprobaciones antes de guardarse (PS-85).
     */
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, String>> datosEnConflicto(DataIntegrityViolationException ex) {
        LOG.warn("Datos en conflicto con la base de datos", ex);
        return error(HttpStatus.CONFLICT, "Esos datos ya existen o acaban de cambiar. Recarga e inténtalo de nuevo");
    }

    /**
     * El resto de errores, también en español y con el formato { error } (PS-85). Los de Spring (404, 405, 415…)
     * conservan su código y sus cabeceras; los inesperados son un 500 sin detalles internos, que quedan en el log.
     */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, String>> otros(Exception ex) {
        if (ex instanceof ErrorResponse conocido) {
            String mensaje = switch (conocido.getStatusCode().value()) {
                case 404 -> "Esa dirección no existe";
                case 405 -> "Esa dirección no admite este tipo de petición";
                case 415 -> "Los datos tienen que enviarse en formato JSON";
                default -> "La petición no es válida";
            };
            return ResponseEntity.status(conocido.getStatusCode()).headers(conocido.getHeaders())
                    .contentType(MediaType.APPLICATION_JSON).body(Map.of("error", mensaje));
        }
        LOG.error("Error inesperado", ex);
        return error(HttpStatus.INTERNAL_SERVER_ERROR, "Error en el servidor. Inténtalo de nuevo más tarde");
    }

    private static ResponseEntity<Map<String, String>> error(HttpStatus estado, String mensaje) {
        return ResponseEntity.status(estado).body(Map.of("error", mensaje));
    }
}
