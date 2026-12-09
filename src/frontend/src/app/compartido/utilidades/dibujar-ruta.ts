import { PuntoGps } from '../../core/modelos/ruta';
import { Coordenada, haversineMetros } from '../../core/servicios/calculo';

/** Cada cuántos metros se pone un punto entre dos marcas del mapa (como lo haría el GPS) */
export const PASO_DIBUJO_M = 20;

/** Ritmos que se pueden elegir al dibujar una ruta, en segundos por km (de 3:30 a 8:00) */
export const RITMOS_DIBUJO: readonly number[] = Array.from({ length: 19 }, (_, i) => 210 + i * 15);

/** Metros totales de una línea de marcas (y del regreso a la salida si se cierra el circuito) */
export function metrosDibujo(marcas: readonly Coordenada[], cerrar = false): number {
  const lista = cerrar && marcas.length > 2 ? [...marcas, marcas[0]] : marcas;
  let total = 0;
  for (let i = 1; i < lista.length; i++) total += haversineMetros(lista[i - 1], lista[i]);
  return total;
}

/**
 * Convierte las marcas que has tocado en el mapa en una ruta que se puede correr (PS-101):
 * - rellena con un punto cada PASO_DIBUJO_M metros, así el reloj ve avanzar a la sombra suave
 *   y los sectores se reparten bien;
 * - pone a cada punto el tiempo que tardaría alguien al ritmo elegido. Esa es la "grabación"
 *   de la ruta: tu primera sombra corre justo a ese ritmo.
 * Con `cerrar` añade la vuelta a la salida (un circuito).
 */
export function rutaDibujada(
  marcas: readonly Coordenada[],
  ritmoSegundosKm: number,
  cerrar = false,
): PuntoGps[] {
  if (marcas.length < 2) return [];
  const lista = cerrar && marcas.length > 2 ? [...marcas, marcas[0]] : marcas;
  const puntos: PuntoGps[] = [];
  let metros = 0;
  const anadir = (c: Coordenada) =>
    puntos.push({
      latitud: redondear(c.latitud),
      longitud: redondear(c.longitud),
      tiempoSegundos: Math.round((metros / 1000) * ritmoSegundosKm),
    });
  anadir(lista[0]);
  for (let i = 1; i < lista.length; i++) {
    const a = lista[i - 1];
    const b = lista[i];
    const tramo = haversineMetros(a, b);
    const pasos = Math.max(1, Math.ceil(tramo / PASO_DIBUJO_M));
    for (let p = 1; p <= pasos; p++) {
      const f = p / pasos;
      metros += tramo / pasos;
      anadir({
        latitud: a.latitud + (b.latitud - a.latitud) * f,
        longitud: a.longitud + (b.longitud - a.longitud) * f,
      });
    }
  }
  return puntos;
}

/** 6 decimales ≈ 10 cm: de sobra para una ruta y el JSON pesa menos */
function redondear(grados: number): number {
  return Math.round(grados * 1e6) / 1e6;
}
