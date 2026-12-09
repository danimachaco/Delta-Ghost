package com.rutafantasma.backend.dto;

import java.util.List;

/**
 * Ranking de una ruta: GET /api/rutas/{id}/ranking
 * Mismos nombres que el modelo `RankingRuta` del frontend (PS-65).
 * @param entradas la mejor marca de cada corredor, de la más rápida a la más lenta
 * @param leyenda  la leyenda local (PS-100): quien más la ha corrido en 90 días, o null si nadie
 */
public record RankingResponse(String rutaId, String rutaNombre, List<PuestoRankingDto> entradas, LeyendaDto leyenda) {
}
