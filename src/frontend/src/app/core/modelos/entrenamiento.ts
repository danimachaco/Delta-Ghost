/**
 * Entrenamientos personalizados (PS-102): una sesión dividida en tramos, cada uno con su
 * distancia y el ritmo al que hay que correrlo. Por ejemplo, "hasta el km 2 a 7:30 /km y el
 * km 3 apretando a 7:00 /km".
 */

/** Un tramo del entrenamiento */
export interface TramoEntreno {
  /** Metros del tramo */
  metros: number;
  /** Ritmo objetivo en segundos por km (420 = 7:00 /km) */
  ritmoSegundosKm: number;
  /** Lo que se enseña y se dice al empezar el tramo: "Suave", "¡Ahora aprieta!"… */
  nombre: string;
}

export interface Entrenamiento {
  id: string;
  nombre: string;
  /** Emoji de la tarjeta */
  emoji: string;
  descripcion: string;
  /** Nivel orientativo: los predefinidos son para empezar */
  nivel: 'principiante' | 'intermedio' | 'propio';
  tramos: TramoEntreno[];
}

/** Cómo vas respecto al ritmo objetivo */
export type EstadoRitmo = 'bien' | 'lento' | 'rapido' | 'sin-datos';

/** Resultado de un tramo ya terminado */
export interface ResultadoTramo {
  nombre: string;
  metros: number;
  objetivoSegundosKm: number;
  segundos: number;
  ritmoSegundosKm: number;
  /** true si el ritmo medio del tramo quedó dentro del margen del objetivo */
  cumplido: boolean;
}
