import { PuntoGps } from '../../core/modelos/ruta';
import { haversineMetros } from '../../core/servicios/calculo';

/** Un kilómetro de la carrera (parcial), como los "splits" de Strava */
export interface Parcial {
  /** Número de kilómetro: 1, 2, 3… El último puede ser incompleto */
  km: number;
  /** Metros de este parcial (1000, salvo el último) */
  metros: number;
  segundos: number;
  /** Ritmo del parcial en segundos por km */
  ritmoSegundosKm: number;
}

/** Desnivel acumulado, en metros */
export interface Desnivel {
  subida: number;
  bajada: number;
  minima: number;
  maxima: number;
}

/** Un punto del perfil de altura: a cuántos km de la salida y a qué altura */
export interface PuntoPerfil {
  km: number;
  altitud: number;
}

/** Cambios de altura menores que esto se ignoran: el GPS "tiembla" unos metros en vertical */
export const UMBRAL_DESNIVEL_M = 3;

/** Metros desde la salida hasta cada punto del recorrido */
function acumuladas(puntos: readonly PuntoGps[]): number[] {
  const lista = [0];
  for (let i = 1; i < puntos.length; i++) {
    lista.push(lista[i - 1] + haversineMetros(puntos[i - 1], puntos[i]));
  }
  return lista;
}

/**
 * Parciales por kilómetro (PS-98): en qué momento pasaste por cada km (interpolando entre las dos
 * lecturas del GPS de alrededor) y cuánto tardaste en cada uno. Si el último km está a medias, se
 * incluye si tiene al menos 100 m, con su ritmo calculado sobre lo que hiciste.
 */
export function parcialesPorKm(puntos: readonly PuntoGps[]): Parcial[] {
  if (puntos.length < 2) return [];
  const metros = acumuladas(puntos);
  const total = metros[metros.length - 1];
  const parciales: Parcial[] = [];
  let anteriorSegundos = puntos[0].tiempoSegundos;
  let i = 1;
  for (let km = 1; km * 1000 <= total; km++) {
    const objetivo = km * 1000;
    while (metros[i] < objetivo) i++;
    const fraccion = (objetivo - metros[i - 1]) / (metros[i] - metros[i - 1] || 1);
    const momento =
      puntos[i - 1].tiempoSegundos +
      fraccion * (puntos[i].tiempoSegundos - puntos[i - 1].tiempoSegundos);
    parciales.push({
      km,
      metros: 1000,
      segundos: momento - anteriorSegundos,
      ritmoSegundosKm: momento - anteriorSegundos,
    });
    anteriorSegundos = momento;
  }
  const resto = total - parciales.length * 1000;
  if (resto >= 100) {
    const segundos = puntos[puntos.length - 1].tiempoSegundos - anteriorSegundos;
    parciales.push({
      km: parciales.length + 1,
      metros: resto,
      segundos,
      ritmoSegundosKm: (segundos / resto) * 1000,
    });
  }
  return parciales;
}

/**
 * Desnivel positivo y negativo (PS-98). Solo cuentan los cambios de altura de al menos
 * UMBRAL_DESNIVEL_M: así el ruido del GPS en vertical no suma metros que no has subido.
 * Devuelve null si el GPS no ha dado altitudes (por ejemplo, en un ordenador).
 */
export function calcularDesnivel(puntos: readonly PuntoGps[]): Desnivel | null {
  const alturas = puntos.map((p) => p.altitud).filter((a): a is number => typeof a === 'number');
  if (alturas.length < 2) return null;
  let subida = 0;
  let bajada = 0;
  let referencia = alturas[0];
  for (const altura of alturas.slice(1)) {
    const cambio = altura - referencia;
    if (Math.abs(cambio) >= UMBRAL_DESNIVEL_M) {
      if (cambio > 0) subida += cambio;
      else bajada -= cambio;
      referencia = altura;
    }
  }
  return {
    subida: Math.round(subida),
    bajada: Math.round(bajada),
    minima: Math.round(Math.min(...alturas)),
    maxima: Math.round(Math.max(...alturas)),
  };
}

/** Perfil de altura con como mucho `muestras` puntos, para el gráfico (PS-98) */
export function perfilAltura(puntos: readonly PuntoGps[], muestras = 40): PuntoPerfil[] {
  const metros = acumuladas(puntos);
  const conAltura = puntos
    .map((p, i) => ({ km: metros[i] / 1000, altitud: p.altitud }))
    .filter((p): p is PuntoPerfil => typeof p.altitud === 'number');
  if (conAltura.length < 2) return [];
  const paso = Math.max(1, Math.ceil(conAltura.length / muestras));
  const perfil = conAltura.filter((_, i) => i % paso === 0);
  if (perfil.at(-1) !== conAltura.at(-1)) perfil.push(conAltura.at(-1)!);
  return perfil.map((p) => ({ km: Math.round(p.km * 100) / 100, altitud: Math.round(p.altitud) }));
}
