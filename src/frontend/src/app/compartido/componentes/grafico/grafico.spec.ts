import { crearConfiguracion, DatosGrafico } from './grafico';

describe('crearConfiguracion (Chart.js)', () => {
  const base: DatosGrafico = {
    tipo: 'bar',
    etiquetas: ['3 nov', '10 nov'],
    valores: [5.2, 12.4],
    nombreSerie: 'Distancia',
    formato: (valor) => `${valor} km`,
    colores: { serie: '#957aff', serieExtra: '#8b949e', texto: '#8b949e', rejilla: '#30363d' },
    animar: true,
  };

  it('pasa las etiquetas, los valores y los colores de la app', () => {
    const configuracion = crearConfiguracion(base);
    expect(configuracion.type).toBe('bar');
    expect(configuracion.data.labels).toEqual(['3 nov', '10 nov']);
    expect(configuracion.data.datasets[0].data).toEqual([5.2, 12.4]);
    expect(configuracion.data.datasets[0].backgroundColor).toBe('#957aff');
  });

  it('las barras empiezan en 0 y la línea no (para ver bien los cambios de ritmo)', () => {
    const barras = crearConfiguracion(base).options?.scales?.['y'] as { beginAtZero: boolean };
    const linea = crearConfiguracion({ ...base, tipo: 'line' }).options?.scales?.['y'] as {
      beginAtZero: boolean;
    };
    expect(barras.beginAtZero).toBe(true);
    expect(linea.beginAtZero).toBe(false);
  });

  it('el tooltip escribe el valor con el formato de la app', () => {
    const tooltip = crearConfiguracion(base).options?.plugins?.tooltip?.callbacks?.label as (
      c: unknown,
    ) => string;
    expect(tooltip({ parsed: { y: 12.4 }, dataset: { label: 'Distancia' } })).toBe(
      'Distancia: 12.4 km',
    );
  });

  it('sin animación si el usuario ha pedido reducir el movimiento', () => {
    expect(crearConfiguracion({ ...base, animar: false }).options?.animation).toBe(false);
    expect(crearConfiguracion(base).options?.animation).toBeUndefined();
  });
  it('PS-88: con una segunda serie pinta las dos y enseña la leyenda', () => {
    const configuracion = crearConfiguracion({
      ...base,
      serieExtra: { nombre: 'Sombra', valores: [6, 11] },
    });
    expect(configuracion.data.datasets.map((d) => d.label)).toEqual(['Distancia', 'Sombra']);
    expect(configuracion.data.datasets[1].backgroundColor).toBe('#8b949e');
    expect(configuracion.options?.plugins?.legend?.display).toBe(true);
    // Con una sola serie la leyenda sobra
    expect(crearConfiguracion(base).options?.plugins?.legend?.display).toBe(false);
  });

  it('PS-88: en horizontal los valores van en el eje x y el tooltip lee ese eje', () => {
    const configuracion = crearConfiguracion({ ...base, horizontal: true });
    expect(configuracion.options?.indexAxis).toBe('y');
    const x = configuracion.options?.scales?.['x'] as { beginAtZero: boolean };
    expect(x.beginAtZero).toBe(true);
    const tooltip = configuracion.options?.plugins?.tooltip?.callbacks?.label as (
      c: unknown,
    ) => string;
    expect(tooltip({ parsed: { x: 3 }, dataset: { label: 'Distancia' } })).toBe('Distancia: 3 km');
  });
});
