import { PuntoGps } from './ruta';

/** Distancia de cada sector por defecto (criterio de la HU-47). */
export const DISTANCIA_SECTOR_METROS = 500;

/** Un sector de una carrera comparado con el mismo sector de la sombra. */
export interface Sector {
  /** Número de sector, empezando en 1 */
  indice: number;
  /** Segundos que ha tardado el corredor */
  tiempoSegundos: number;
  /** Segundos que tardó la sombra en ese mismo sector */
  sombraSegundos: number;
}

/** Una carrera terminada, lista para mostrar en el resumen. */
export interface Carrera {
  rutaNombre: string;
  sectores: Sector[];
  /**
   * Puntos de la ruta corrida, para dibujar el mapa del resumen (PS-88). Sin ellos el mapa usa el
   * recorrido de ejemplo.
   */
  puntos?: PuntoGps[];
  /** Longitud real de la ruta en metros (PS-88). Sin ella se estima con DISTANCIA_SECTOR_METROS */
  distanciaMetros?: number;
  /** PS-98: los puntos que de verdad has corrido (con su tiempo y, si hay, altitud) */
  recorrido?: PuntoGps[];
  /** PS-98: tu tiempo total en segundos */
  tiempoTotalSegundos?: number;
  /** PS-98: cuándo se corrió (ISO) */
  fecha?: string;
}
