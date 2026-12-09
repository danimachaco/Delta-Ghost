/**
 * Modelos del ranking de una ruta. Es el contrato de la API de la PS-64
 * (GET /api/rutas/{id}/ranking), anotado también en CLAUDE.md.
 */

/** Un corredor en el ranking: su mejor carrera en la ruta */
export interface EntradaRanking {
  /** Puesto, empezando en 1 (el más rápido) */
  posicion: number;
  /** Quién ha corrido. Solo id y nombre: el email de otros corredores no se enseña. */
  usuario: { id: string; nombre: string };
  /** Tiempo de su mejor carrera en la ruta, en segundos */
  tiempoTotalSegundos: number;
  /** Fecha ISO de esa carrera */
  fecha: string;
}

/** Ranking de una ruta → GET /api/rutas/{id}/ranking */
export interface RankingRuta {
  rutaId: string;
  rutaNombre: string;
  /** Del más rápido al más lento, una entrada por corredor */
  entradas: EntradaRanking[];
  /** Leyenda local (PS-100): quien más veces ha corrido la ruta en 90 días. Falta en servidores antiguos */
  leyenda?: LeyendaLocal | null;
}

/** La leyenda local de una ruta (PS-100), como las "Local Legends" de Strava */
export interface LeyendaLocal {
  usuario: { id: string; nombre: string };
  /** Veces que ha corrido la ruta en los últimos 90 días */
  carreras: number;
  /** true si la leyenda eres tú */
  tuya: boolean;
}
