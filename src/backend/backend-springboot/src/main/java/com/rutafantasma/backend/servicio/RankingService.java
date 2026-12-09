package com.rutafantasma.backend.servicio;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.Map;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.rutafantasma.backend.dto.CorredorDto;
import com.rutafantasma.backend.dto.LeyendaDto;
import com.rutafantasma.backend.dto.PuestoRankingDto;
import com.rutafantasma.backend.dto.RankingResponse;
import com.rutafantasma.backend.modelo.Ruta;

/** Ranking de una ruta (PS-64): la mejor marca de cada corredor que la ha corrido. */
@Service
public class RankingService {

    private final AccesoRutas acceso;
    private final MarcasService marcas;

    public RankingService(AccesoRutas acceso, MarcasService marcas) {
        this.acceso = acceso;
        this.marcas = marcas;
    }

    @Transactional(readOnly = true)
    public RankingResponse ranking(Long usuarioId, Long rutaId) {
        Ruta ruta = acceso.visible(usuarioId, rutaId);
        List<Marca> mejores = marcas.mejorPorCorredor(ruta);
        long primero = mejores.get(0).tiempoTotalSegundos();

        List<PuestoRankingDto> puestos = new ArrayList<>();
        for (int i = 0; i < mejores.size(); i++) {
            Marca m = mejores.get(i);
            // Si empata con el anterior comparte su puesto (1, 2, 2, 4…), como en las clasificaciones deportivas
            int posicion = i > 0 && m.tiempoTotalSegundos() == mejores.get(i - 1).tiempoTotalSegundos()
                    ? puestos.get(i - 1).posicion()
                    : i + 1;
            puestos.add(new PuestoRankingDto(
                    posicion,
                    CorredorDto.de(m.usuario()),
                    m.tiempoTotalSegundos(),
                    m.carreraId(),
                    m.fecha(),
                    m.tiempoTotalSegundos() - primero,
                    m.usuario().getId().equals(usuarioId)));
        }
        return new RankingResponse(String.valueOf(ruta.getId()), ruta.getNombre(), puestos, leyenda(ruta, usuarioId));
    }

    /** Días que cuentan para la leyenda local, como en Strava */
    static final int DIAS_LEYENDA = 90;

    /**
     * Leyenda local (PS-100): el corredor con más carreras en la ruta en los últimos 90 días (la grabación
     * cuenta como una). Si dos empatan, gana quien la corrió más recientemente. Null si nadie la ha corrido.
     */
    private LeyendaDto leyenda(Ruta ruta, Long usuarioId) {
        LocalDateTime desde = LocalDateTime.now().minusDays(DIAS_LEYENDA);
        Map<Long, Long> veces = new HashMap<>();
        Map<Long, Marca> ultima = new HashMap<>();
        for (Marca m : marcas.todas(ruta)) {
            if (m.fecha() == null || m.fecha().isBefore(desde)) {
                continue;
            }
            Long id = m.usuario().getId();
            veces.merge(id, 1L, Long::sum);
            ultima.merge(id, m, (a, b) -> b.fecha().isAfter(a.fecha()) ? b : a);
        }
        return veces.keySet().stream()
                .max(Comparator.<Long>comparingLong(veces::get).thenComparing(id -> ultima.get(id).fecha()))
                .map(id -> new LeyendaDto(CorredorDto.de(ultima.get(id).usuario()), veces.get(id), id.equals(usuarioId)))
                .orElse(null);
    }
}
