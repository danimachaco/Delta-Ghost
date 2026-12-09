import { juzgarRitmo, metrosTotales, ritmoReciente, segundosObjetivo, tramoEn } from './entreno';

const tramos = [
  { metros: 2000, ritmoSegundosKm: 450, nombre: 'Suave' },
  { metros: 1000, ritmoSegundosKm: 420, nombre: '¡Aprieta!' },
];

describe('entrenamientos por tramos (PS-102)', () => {
  it('suma la distancia y el tiempo objetivo de todos los tramos', () => {
    expect(metrosTotales(tramos)).toBe(3000);
    expect(segundosObjetivo(tramos)).toBe(900 + 420);
  });

  it('sabe en qué tramo estás y cuánto le queda', () => {
    expect(tramoEn(tramos, 0)).toEqual({
      indice: 0,
      metrosEnTramo: 0,
      restantes: 2000,
      terminado: false,
    });
    expect(tramoEn(tramos, 2300)).toEqual({
      indice: 1,
      metrosEnTramo: 300,
      restantes: 700,
      terminado: false,
    });
    expect(tramoEn(tramos, 3005).terminado).toBe(true);
    expect(tramoEn(tramos, 3005).indice).toBe(1);
  });

  it('el ritmo actual sale de los últimos 200 m', () => {
    // 400 m: los primeros 200 a 7:00 /km (84 s) y los últimos 200 a 5:00 /km (60 s)
    const muestras = [
      { metros: 0, segundos: 0 },
      { metros: 100, segundos: 42 },
      { metros: 200, segundos: 84 },
      { metros: 300, segundos: 114 },
      { metros: 400, segundos: 144 },
    ];
    expect(ritmoReciente(muestras)).toBeCloseTo(300, 0);
  });

  it('sin distancia suficiente todavía no hay ritmo', () => {
    expect(ritmoReciente([])).toBeNull();
    expect(
      ritmoReciente([
        { metros: 0, segundos: 0 },
        { metros: 20, segundos: 8 },
      ]),
    ).toBeNull();
  });

  it('juzga el ritmo con un margen de 15 s/km (más segundos por km = más lento)', () => {
    expect(juzgarRitmo(420, 430)).toBe('bien');
    expect(juzgarRitmo(420, 440)).toBe('lento');
    expect(juzgarRitmo(420, 400)).toBe('rapido');
    expect(juzgarRitmo(420, null)).toBe('sin-datos');
  });
});
