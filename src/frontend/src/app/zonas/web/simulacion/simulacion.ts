import { rutaDibujada } from '../../../compartido/utilidades/dibujar-ruta';
import { Coordenada, haversineMetros } from '../../../core/servicios/calculo';

/**
 * Datos de la carrera de ejemplo de la web (PS-103): una vuelta al parque del Retiro de Madrid por
 * sus calles, tú contra tu sombra. Todo se calcula aquí, sin backend, para que cualquiera lo vea.
 */

/** Esquinas de la vuelta al Retiro (Alcalá, Menéndez Pelayo, Reina Cristina y Alfonso XII) */
export const VUELTA_RETIRO: readonly Coordenada[] = [
  { latitud: 40.41995, longitud: -3.68695 },
  { latitud: 40.42085, longitud: -3.6838 },
  { latitud: 40.4216, longitud: -3.6806 },
  { latitud: 40.4221, longitud: -3.6782 },
  { latitud: 40.4199, longitud: -3.6772 },
  { latitud: 40.416, longitud: -3.67735 },
  { latitud: 40.412, longitud: -3.6777 },
  { latitud: 40.4086, longitud: -3.6784 },
  { latitud: 40.40775, longitud: -3.6806 },
  { latitud: 40.4087, longitud: -3.6849 },
  { latitud: 40.4106, longitud: -3.6889 },
  { latitud: 40.4139, longitud: -3.69045 },
  { latitud: 40.4171, longitud: -3.68995 },
];

/** Ritmo de tu sombra (tu mejor marca) en s/km */
export const RITMO_SOMBRA = 330;
/** Cómo corres tú en cada sector respecto a tu sombra: 0,985 = un 1,5 % más rápido */
export const FACTORES_SECTOR = [0.985, 1.04, 0.93] as const;
/** Si ganas un sector por más de esto, es el mejor tiempo de todos los corredores (morado) */
export const MARGEN_MORADO_S = 15;

export type ResultadoSector = 'mejor' | 'peor' | 'morado';

export interface Simulacion {
  puntos: Coordenada[];
  /** Metros desde la salida hasta cada punto */
  metros: number[];
  /** Segundo en que pasa tu sombra por cada punto */
  sombra: number[];
  /** Segundo en que pasas tú por cada punto */
  tu: number[];
  /** Índice del punto donde termina cada sector */
  finSector: number[];
  totalMetros: number;
}

/** Prepara la carrera: un punto cada 20 m, los tiempos de la sombra y los tuyos por sector */
export function crearSimulacion(): Simulacion {
  const ruta = rutaDibujada(VUELTA_RETIRO, RITMO_SOMBRA, true);
  const puntos = ruta.map(({ latitud, longitud }) => ({ latitud, longitud }));
  const metros = [0];
  for (let i = 1; i < puntos.length; i++) {
    metros.push(metros[i - 1] + haversineMetros(puntos[i - 1], puntos[i]));
  }
  const totalMetros = metros.at(-1)!;
  const sombra = metros.map((m) => (m / 1000) * RITMO_SOMBRA);
  const finSector = [1, 2, 3].map((s) => {
    const objetivo = (totalMetros * s) / 3;
    const i = metros.findIndex((m) => m >= objetivo - 0.01);
    return i === -1 ? metros.length - 1 : i;
  });
  const tu = [0];
  for (let i = 1; i < puntos.length; i++) {
    const sector = finSector.findIndex((fin) => i <= fin);
    const factor = FACTORES_SECTOR[Math.max(0, sector)];
    tu.push(tu[i - 1] + (sombra[i] - sombra[i - 1]) * factor);
  }
  return { puntos, metros, sombra, tu, finSector, totalMetros };
}

/** Dónde está un corredor en el segundo `t`: posición y metros recorridos (interpolados) */
export function situacion(
  sim: Simulacion,
  tiempos: readonly number[],
  t: number,
): { posicion: Coordenada; metros: number } {
  if (t <= 0) return { posicion: sim.puntos[0], metros: 0 };
  const ultimo = tiempos.length - 1;
  if (t >= tiempos[ultimo]) return { posicion: sim.puntos[ultimo], metros: sim.totalMetros };
  // Búsqueda binaria del tramo en el que está
  let bajo = 0;
  let alto = ultimo;
  while (alto - bajo > 1) {
    const medio = (bajo + alto) >> 1;
    if (tiempos[medio] <= t) bajo = medio;
    else alto = medio;
  }
  const f = (t - tiempos[bajo]) / (tiempos[alto] - tiempos[bajo] || 1);
  const a = sim.puntos[bajo];
  const b = sim.puntos[alto];
  return {
    posicion: {
      latitud: a.latitud + (b.latitud - a.latitud) * f,
      longitud: a.longitud + (b.longitud - a.longitud) * f,
    },
    metros: sim.metros[bajo] + (sim.metros[alto] - sim.metros[bajo]) * f,
  };
}

/** Segundo en que un corredor pasa por `metros` (para comparar en el mismo punto) */
export function tiempoEnMetros(
  sim: Simulacion,
  tiempos: readonly number[],
  metros: number,
): number {
  const i = sim.metros.findIndex((m) => m >= metros);
  if (i <= 0) return i === 0 ? 0 : tiempos.at(-1)!;
  const f = (metros - sim.metros[i - 1]) / (sim.metros[i] - sim.metros[i - 1] || 1);
  return tiempos[i - 1] + (tiempos[i] - tiempos[i - 1]) * f;
}

/** Tu tiempo y el de la sombra en cada sector, con su color */
export function resultadosSectores(sim: Simulacion) {
  return sim.finSector.map((fin, i) => {
    const inicio = i === 0 ? 0 : sim.finSector[i - 1];
    const tu = sim.tu[fin] - sim.tu[inicio];
    const sombra = sim.sombra[fin] - sim.sombra[inicio];
    const resultado: ResultadoSector =
      tu < sombra - MARGEN_MORADO_S ? 'morado' : tu < sombra ? 'mejor' : 'peor';
    return { numero: i + 1, tu, sombra, diferencia: tu - sombra, resultado };
  });
}
