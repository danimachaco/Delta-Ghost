import {
  crearSimulacion,
  resultadosSectores,
  situacion,
  tiempoEnMetros,
  RITMO_SOMBRA,
} from './simulacion';

describe('simulación de carrera de la web (PS-103)', () => {
  const sim = crearSimulacion();

  it('es una vuelta al Retiro de unos 4,5 km que acaba donde empieza', () => {
    expect(sim.totalMetros).toBeGreaterThan(4000);
    expect(sim.totalMetros).toBeLessThan(5500);
    expect(sim.puntos.at(-1)!.latitud).toBeCloseTo(sim.puntos[0].latitud, 5);
    expect(sim.finSector.length).toBe(3);
  });

  it('la sombra corre a ritmo constante y tú cambias de ritmo en cada sector', () => {
    expect(sim.sombra.at(-1)! / (sim.totalMetros / 1000)).toBeCloseTo(RITMO_SOMBRA, 0);
    expect(sim.tu.at(-1)!).toBeLessThan(sim.sombra.at(-1)!);
  });

  it('cada sector tiene su color: verde, rojo y morado (el mejor de todos)', () => {
    expect(resultadosSectores(sim).map((s) => s.resultado)).toEqual(['mejor', 'peor', 'morado']);
  });

  it('sabe dónde está cada corredor en cada segundo', () => {
    expect(situacion(sim, sim.tu, 0).metros).toBe(0);
    const mitad = situacion(sim, sim.sombra, sim.sombra.at(-1)! / 2);
    expect(mitad.metros).toBeCloseTo(sim.totalMetros / 2, -1);
    expect(situacion(sim, sim.tu, 1e9).metros).toBe(sim.totalMetros);
  });

  it('compara los tiempos en el mismo punto de la ruta', () => {
    const km1 = tiempoEnMetros(sim, sim.sombra, 1000);
    expect(km1).toBeCloseTo(RITMO_SOMBRA, 0);
    expect(tiempoEnMetros(sim, sim.tu, 1000)).toBeLessThan(km1);
  });
});
