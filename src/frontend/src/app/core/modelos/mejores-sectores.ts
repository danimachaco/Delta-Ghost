/**
 * Mejores tiempos por sector de una ruta entre todos sus corredores, como los "sectores morados"
 * de la F1 → GET /api/rutas/{id}/sectores/mejores (PS-67, `MejoresSectoresResponse` del backend).
 */
export interface MejorSector {
  numero: number;
  puntoInicio: number;
  puntoFin: number;
  /** Segundos que se tardó en ESTE sector (no desde la salida) */
  tiempoSegundos: number;
  /** Quién lo hizo: solo id y nombre, como en el ranking */
  usuario: { id: string; nombre: string };
  /** En qué carrera, o null si fue en la grabación de la ruta */
  carreraId: string | null;
  fecha: string;
  /** true si es tuyo */
  tuyo: boolean;
}

export interface MejoresSectores {
  rutaId: string;
  /** El mejor tiempo de cada sector, en orden */
  sectores: MejorSector[];
  /** Suma de los mejores sectores: la vuelta "ideal" que nadie ha hecho entera todavía */
  tiempoIdealSegundos: number;
}
