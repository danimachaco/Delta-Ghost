package com.rutafantasma.backend.controlador;

import java.sql.Connection;
import java.sql.SQLException;
import java.util.Map;

import javax.sql.DataSource;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Comprobación de que el backend está vivo: GET /api/salud → { "estado": "ok" }.
 * La usa Render para saber si el servicio ha arrancado bien, y sirve para comprobar
 * a mano desde el navegador que el backend publicado responde. No necesita token.
 */
@RestController
public class SaludController {

    /** Segundos que se espera la respuesta de la base de datos */
    private static final int ESPERA_BD = 5;

    private final DataSource baseDeDatos;

    public SaludController(DataSource baseDeDatos) {
        this.baseDeDatos = baseDeDatos;
    }

    @GetMapping("/api/salud")
    public Map<String, String> salud() {
        return Map.of("estado", "ok");
    }

    /**
     * Comprueba también la base de datos (PS-84): 200 si responde y 503 si no.
     * Render no usa esta dirección: un corte de la base de datos no se arregla reiniciando el backend.
     */
    @GetMapping("/api/salud/bd")
    public ResponseEntity<Map<String, String>> saludBaseDeDatos() {
        try (Connection conexion = baseDeDatos.getConnection()) {
            if (conexion.isValid(ESPERA_BD)) {
                return ResponseEntity.ok(Map.of("estado", "ok"));
            }
        } catch (SQLException e) {
            // Se responde 503 sin dar detalles de la base de datos
        }
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                .body(Map.of("error", "La base de datos no responde"));
    }
}
