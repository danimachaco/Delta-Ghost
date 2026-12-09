import { EstadoRitmo, TramoEntreno } from '../../core/modelos/entrenamiento';

/** Margen alrededor del ritmo objetivo que se considera "vas bien" (± 15 s/km) */
export const MARGEN_RITMO_S = 15;
/** Metros con los que se calcula tu ritmo actual (los últimos 200 m) */
export const VENTANA_RITMO_M = 200;
/** Por debajo de estos metros recorridos todavía no se da un ritmo (el GPS necesita arrancar) */
export const MINIMO_RITMO_M = 40;

/** Una muestra del entrenamiento: metros recorridos en total y en qué segundo */
export interface Muestra {
  metros: number;
  segundos: number;
}

export function metrosTotales(tramos: readonly TramoEntreno[]): number {
  return tramos.reduce((total, t) => total + t.metros, 0);
}

/** Tiempo que se tardaría haciendo cada tramo justo a su ritmo */
export function segundosObjetivo(tramos: readonly TramoEntreno[]): number {
  return Math.round(tramos.reduce((total, t) => total + (t.metros / 1000) * t.ritmoSegundosKm, 0));
}

/**
 * En qué tramo estás con los metros recorridos. Si ya has hecho todos, devuelve el último con
 * `terminado` a true.
 */
export function tramoEn(
  tramos: readonly TramoEntreno[],
  metros: number,
): { indice: number; metrosEnTramo: number; restantes: number; terminado: boolean } {
  let inicio = 0;
  for (let i = 0; i < tramos.length; i++) {
    const fin = inicio + tramos[i].metros;
    if (metros < fin) {
      return {
        indice: i,
        metrosEnTramo: metros - inicio,
        restantes: fin - metros,
        terminado: false,
      };
    }
    inicio = fin;
  }
  const ultimo = Math.max(0, tramos.length - 1);
  return {
    indice: ultimo,
    metrosEnTramo: tramos[ultimo]?.metros ?? 0,
    restantes: 0,
    terminado: true,
  };
}

/**
 * Tu ritmo actual en s/km con las muestras de los últimos VENTANA_RITMO_M metros (o desde la
 * salida si llevas menos). Null si aún no hay distancia suficiente para que sea fiable.
 */
export function ritmoReciente(muestras: readonly Muestra[]): number | null {
  const ultima = muestras.at(-1);
  if (!ultima || ultima.metros < MINIMO_RITMO_M) return null;
  let desde = muestras[0];
  for (let i = muestras.length - 1; i >= 0; i--) {
    desde = muestras[i];
    if (ultima.metros - muestras[i].metros >= VENTANA_RITMO_M) break;
  }
  const metros = ultima.metros - desde.metros;
  const segundos = ultima.segundos - desde.segundos;
  return metros > 0 && segundos > 0 ? (segundos / metros) * 1000 : null;
}

/** Compara tu ritmo con el objetivo: un ritmo MÁS ALTO en s/km es MÁS LENTO */
export function juzgarRitmo(objetivo: number, actual: number | null): EstadoRitmo {
  if (actual === null) return 'sin-datos';
  if (actual > objetivo + MARGEN_RITMO_S) return 'lento';
  if (actual < objetivo - MARGEN_RITMO_S) return 'rapido';
  return 'bien';
}
