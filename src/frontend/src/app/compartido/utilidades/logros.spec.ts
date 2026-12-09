import { Estadisticas } from '../../core/modelos/estadisticas';
import { calcularLogros } from './logros';

/** Estadísticas de ejemplo con los totales que se indiquen */
function estadisticas(
  cambios: Partial<Estadisticas['resumen']> = {},
  extra: Partial<Estadisticas> = {},
): Estadisticas {
  return {
    resumen: {
      carreras: 0,
      rutasCorridas: 0,
      distanciaTotalMetros: 0,
      tiempoTotalSegundos: 0,
      ritmoMedioSegundosKm: null,
      mejorRitmoSegundosKm: null,
      carreraMasLargaMetros: 0,
      ...cambios,
    },
    semanas: [],
    rutas: [],
    evolucion: [],
    ...extra,
  };
}

const buscar = (logros: ReturnType<typeof calcularLogros>, id: string) =>
  logros.find((l) => l.id === id)!;

describe('calcularLogros (PS-94)', () => {
  it('sin estadísticas no hay ningún logro conseguido', () => {
    const logros = calcularLogros(null);
    expect(logros.length).toBe(12);
    expect(logros.every((l) => !l.conseguido && l.progreso === 0)).toBe(true);
  });

  it('la primera carrera da "Primera zancada" y cuenta para "Constancia"', () => {
    const logros = calcularLogros(estadisticas({ carreras: 1 }));
    expect(buscar(logros, 'primera').conseguido).toBe(true);
    expect(buscar(logros, 'constante').progreso).toBeCloseTo(0.2);
    expect(buscar(logros, 'constante').textoProgreso).toBe('1 / 5 carreras');
  });

  it('los km acumulados desbloquean 5K y 10K y avanzan hacia la media maratón', () => {
    const logros = calcularLogros(estadisticas({ distanciaTotalMetros: 12_345 }));
    expect(buscar(logros, '5k').conseguido).toBe(true);
    expect(buscar(logros, '10k').conseguido).toBe(true);
    expect(buscar(logros, 'media').conseguido).toBe(false);
    expect(buscar(logros, 'media').textoProgreso).toBe('12,3 / 21,1 km');
  });

  it('batir una marca, una semana de 3 carreras y bajar de 5:00/km tienen su medalla', () => {
    const logros = calcularLogros(
      estadisticas(
        { mejorRitmoSegundosKm: 290 },
        {
          rutas: [
            {
              rutaId: '1',
              nombre: 'Parque',
              carreras: 2,
              primerTiempoSegundos: 600,
              mejorTiempoSegundos: 580,
              ultimoTiempoSegundos: 580,
              mejoraSegundos: 20,
            },
          ],
          semanas: [
            { inicio: '2026-12-07', carreras: 3, distanciaMetros: 9000, tiempoSegundos: 3000 },
          ],
        },
      ),
    );
    expect(buscar(logros, 'sombra').conseguido).toBe(true);
    expect(buscar(logros, 'semana').conseguido).toBe(true);
    expect(buscar(logros, 'rayo').conseguido).toBe(true);
  });

  it('primero salen los conseguidos y después los que tienes más cerca', () => {
    const logros = calcularLogros(estadisticas({ carreras: 4, distanciaTotalMetros: 1000 }));
    expect(logros[0].conseguido).toBe(true);
    const pendientes = logros.filter((l) => !l.conseguido).map((l) => l.progreso);
    expect(pendientes).toEqual([...pendientes].sort((a, b) => b - a));
  });
});
