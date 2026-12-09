import { haversineMetros } from '../../core/servicios/calculo';
import { PASO_DIBUJO_M, RITMOS_DIBUJO, metrosDibujo, rutaDibujada } from './dibujar-ruta';

/** Marca a `metros` al norte de la salida */
const norte = (metros: number) => ({ latitud: 40 + metros / 111_195, longitud: -3.7 });
/** Marca a `metros` al este de la salida */
const este = (metros: number) => ({
  latitud: 40,
  longitud: -3.7 + metros / (111_195 * Math.cos((40 * Math.PI) / 180)),
});

describe('dibujar una ruta (PS-101)', () => {
  it('mide la línea y, si se cierra el circuito, también la vuelta a la salida', () => {
    const marcas = [norte(0), norte(300), este(300)];
    const abierta = metrosDibujo(marcas);
    expect(abierta).toBeCloseTo(300 + Math.hypot(300, 300), -1);
    expect(metrosDibujo(marcas, true)).toBeCloseTo(abierta + 300, -1);
  });

  it('rellena con un punto cada 20 m como mucho y pone los tiempos al ritmo elegido', () => {
    const puntos = rutaDibujada([norte(0), norte(1000)], 300); // 1 km a 5:00 /km
    expect(puntos.length).toBe(1000 / PASO_DIBUJO_M + 1);
    expect(puntos[0].tiempoSegundos).toBe(0);
    expect(puntos.at(-1)!.tiempoSegundos).toBe(300);
    for (let i = 1; i < puntos.length; i++) {
      expect(haversineMetros(puntos[i - 1], puntos[i])).toBeLessThanOrEqual(PASO_DIBUJO_M + 0.5);
      expect(puntos[i].tiempoSegundos).toBeGreaterThanOrEqual(puntos[i - 1].tiempoSegundos);
    }
  });

  it('cerrar el circuito termina la ruta en la salida', () => {
    const puntos = rutaDibujada([norte(0), norte(200), este(200)], 360, true);
    expect(puntos.at(-1)!.latitud).toBeCloseTo(40, 5);
    expect(puntos.at(-1)!.longitud).toBeCloseTo(-3.7, 5);
  });

  it('con menos de dos marcas no hay ruta', () => {
    expect(rutaDibujada([norte(0)], 300)).toEqual([]);
  });

  it('ofrece ritmos de 3:30 a 8:00 /km', () => {
    expect(RITMOS_DIBUJO[0]).toBe(210);
    expect(RITMOS_DIBUJO.at(-1)).toBe(480);
  });
});
