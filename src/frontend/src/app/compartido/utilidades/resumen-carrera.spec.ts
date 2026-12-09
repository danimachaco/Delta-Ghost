import { PuntoGps } from '../../core/modelos/ruta';
import { calcularDesnivel, parcialesPorKm, perfilAltura } from './resumen-carrera';

/** Punto a `metros` al norte de la salida, a los `segundos` indicados y con altitud opcional */
const punto = (metros: number, segundos: number, altitud?: number): PuntoGps => ({
  latitud: 40 + metros / 111_195,
  longitud: -3.7,
  tiempoSegundos: segundos,
  ...(altitud !== undefined ? { altitud } : {}),
});

describe('resumen de carrera (PS-98)', () => {
  it('parciales por km: interpola el paso por cada kilómetro', () => {
    // 2,5 km: el 1.º a 5:00/km, el 2.º a 6:00/km y medio km final en 2:30 (5:00/km)
    const puntos = [punto(0, 0), punto(1000, 300), punto(2000, 660), punto(2500, 810)];
    const parciales = parcialesPorKm(puntos);
    expect(parciales.map((p) => p.km)).toEqual([1, 2, 3]);
    expect(parciales[0].segundos).toBeCloseTo(300, 0);
    expect(parciales[1].segundos).toBeCloseTo(360, 0);
    expect(parciales[2].metros).toBeCloseTo(500, 0);
    expect(parciales[2].ritmoSegundosKm).toBeCloseTo(300, 0);
  });

  it('el paso por el km se calcula aunque caiga entre dos lecturas', () => {
    const puntos = [punto(0, 0), punto(800, 240), punto(1200, 360)];
    expect(parcialesPorKm(puntos)[0].segundos).toBeCloseTo(300, 0);
  });

  it('un último tramo de menos de 100 m no cuenta como parcial', () => {
    expect(parcialesPorKm([punto(0, 0), punto(1050, 315)]).length).toBe(1);
    expect(parcialesPorKm([punto(0, 0)])).toEqual([]);
  });

  it('desnivel: suma subidas y bajadas e ignora el temblor vertical del GPS', () => {
    const puntos = [
      punto(0, 0, 600),
      punto(100, 30, 601), // +1 m: ruido, no cuenta
      punto(200, 60, 610), // +10 m
      punto(300, 90, 604), // -6 m
      punto(400, 120, 620), // +16 m
    ];
    expect(calcularDesnivel(puntos)).toEqual({ subida: 26, bajada: 6, minima: 600, maxima: 620 });
  });

  it('sin altitudes (por ejemplo, en un ordenador) no hay desnivel ni perfil', () => {
    const puntos = [punto(0, 0), punto(500, 150)];
    expect(calcularDesnivel(puntos)).toBeNull();
    expect(perfilAltura(puntos)).toEqual([]);
  });

  it('perfil de altura: como mucho las muestras pedidas, con la última incluida', () => {
    const puntos = Array.from({ length: 101 }, (_, i) => punto(i * 50, i * 15, 600 + (i % 10)));
    const perfil = perfilAltura(puntos, 20);
    expect(perfil.length).toBeLessThanOrEqual(21);
    expect(perfil[0]).toEqual({ km: 0, altitud: 600 });
    expect(perfil.at(-1)!.km).toBeCloseTo(5, 1);
  });
});
