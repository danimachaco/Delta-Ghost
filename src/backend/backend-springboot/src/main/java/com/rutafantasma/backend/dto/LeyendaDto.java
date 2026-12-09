package com.rutafantasma.backend.dto;

/**
 * Leyenda local de una ruta (PS-100): el corredor que más veces la ha corrido en los últimos 90 días,
 * como las "Local Legends" de Strava. Premia la constancia, no la velocidad.
 * @param usuario  quién es (solo id y nombre)
 * @param carreras cuántas veces la ha corrido en esos 90 días
 * @param tuya     true si la leyenda es el usuario que pide el ranking
 */
public record LeyendaDto(CorredorDto usuario, long carreras, boolean tuya) {
}
