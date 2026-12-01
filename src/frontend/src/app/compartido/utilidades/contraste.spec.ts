import { CONTRASTE_GRAFICO, CONTRASTE_TEXTO, contraste, luminancia, rgb } from './contraste';

/**
 * Colores de styles.css que usa la pantalla del reloj.
 * ¡Si cambias un color en styles.css, cámbialo también aquí! Así esta prueba avisa
 * si el color nuevo no tiene contraste suficiente.
 */
const PALETA: Record<string, string> = {
  '--color-fondo': '#0d1117',
  '--color-superficie': '#161b22',
  '--color-texto': '#e6edf3',
  '--color-texto-suave': '#8b949e',
  '--color-primario': '#957aff',
  '--color-boton': '#6a4ce8',
  '--color-borde-control': '#6e7681',
  '--color-mejor': '#2ecc71',
  '--color-peor': '#e74c3c',
  '--color-morado': '#d04dff',
  '--reloj-boton': '#6a4ce8',
  '--reloj-boton-terminar': '#c0392b',
  '--reloj-linea': '#6e7681',
};

function variable(nombre: string): string {
  return PALETA[nombre];
}

describe('contraste (WCAG)', () => {
  it('convierte un color hexadecimal a RGB', () => {
    expect(rgb('#7c5cff')).toEqual([124, 92, 255]);
    expect(() => rgb('rojo')).toThrow();
  });

  it('la luminancia va de 0 (negro) a 1 (blanco)', () => {
    expect(luminancia('#000000')).toBe(0);
    expect(luminancia('#ffffff')).toBe(1);
  });

  it('negro y blanco tienen el contraste máximo (21:1) y un color consigo mismo el mínimo (1:1)', () => {
    expect(contraste('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contraste('#ffffff', '#000000')).toBeCloseTo(21, 5);
    expect(contraste('#7c5cff', '#7c5cff')).toBe(1);
  });

  it('coincide con valores conocidos', () => {
    // #767676 sobre blanco es el gris más claro que pasa 4,5:1
    expect(contraste('#767676', '#ffffff')).toBeCloseTo(4.54, 2);
  });

  /**
   * PS-60: los colores de la pantalla del reloj cumplen los mínimos.
   * Si alguien cambia un color y deja de cumplirse, esta prueba falla.
   */
  describe('colores del reloj', () => {
    const esfera = '#050505';
    const negro = '#000000';
    const blanco = '#ffffff';

    const pares: [string, string, string, number][] = [
      ['texto sobre la esfera', variable('--color-texto'), esfera, CONTRASTE_TEXTO],
      ['texto suave sobre la esfera', variable('--color-texto-suave'), esfera, CONTRASTE_TEXTO],
      ['texto suave sobre el fondo', variable('--color-texto-suave'), negro, CONTRASTE_TEXTO],
      [
        'texto suave sobre una tarjeta',
        variable('--color-texto-suave'),
        variable('--color-superficie'),
        CONTRASTE_TEXTO,
      ],
      ['enlace morado sobre el fondo', variable('--color-primario'), negro, CONTRASTE_TEXTO],
      ['diferencia en verde (texto grande)', variable('--color-mejor'), esfera, CONTRASTE_GRAFICO],
      ['diferencia en rojo (texto grande)', variable('--color-peor'), esfera, CONTRASTE_GRAFICO],
      ['error en rojo (texto normal)', variable('--color-peor'), esfera, CONTRASTE_TEXTO],
      ['texto de los botones morados', blanco, variable('--reloj-boton'), CONTRASTE_TEXTO],
      ['texto del botón Terminar', blanco, variable('--reloj-boton-terminar'), CONTRASTE_TEXTO],
      ['pista de la barra', variable('--reloj-linea'), esfera, CONTRASTE_GRAFICO],
      ['borde de la esfera', variable('--reloj-linea'), negro, CONTRASTE_GRAFICO],
      ['destello verde en el borde', variable('--color-mejor'), negro, CONTRASTE_GRAFICO],
      ['destello rojo en el borde', variable('--color-peor'), negro, CONTRASTE_GRAFICO],
      ['destello morado en el borde (PS-68)', variable('--color-morado'), negro, CONTRASTE_GRAFICO],
      [
        'botón de prueba morado sobre el fondo',
        variable('--color-morado'),
        negro,
        CONTRASTE_GRAFICO,
      ],
    ];

    for (const [nombre, frente, fondo, minimo] of pares) {
      it(`${nombre}: al menos ${minimo}:1`, () => {
        expect(contraste(frente, fondo)).toBeGreaterThanOrEqual(minimo);
      });
    }
  });

  /**
   * PS-89: los colores de la app del móvil (/app) y de la web (/web), sobre sus fondos de verdad
   * (--color-fondo y las tarjetas), no sobre negro: el morado de antes pasaba sobre negro (4,9:1)
   * pero no sobre el fondo de la app (4,4:1) ni sobre las tarjetas (4,0:1).
   */
  describe('colores de la app y la web (PS-89)', () => {
    const blanco = '#ffffff';
    const fondo = variable('--color-fondo');
    const tarjeta = variable('--color-superficie');

    const pares: [string, string, string, number][] = [
      ['texto sobre el fondo', variable('--color-texto'), fondo, CONTRASTE_TEXTO],
      ['texto suave sobre el fondo', variable('--color-texto-suave'), fondo, CONTRASTE_TEXTO],
      ['enlace morado sobre el fondo', variable('--color-primario'), fondo, CONTRASTE_TEXTO],
      ['texto morado sobre una tarjeta', variable('--color-primario'), tarjeta, CONTRASTE_TEXTO],
      ['texto de los botones morados', blanco, variable('--color-boton'), CONTRASTE_TEXTO],
      ['error en rojo sobre una tarjeta', variable('--color-peor'), tarjeta, CONTRASTE_TEXTO],
      [
        'borde de un campo sobre una tarjeta',
        variable('--color-borde-control'),
        tarjeta,
        CONTRASTE_GRAFICO,
      ],
      [
        'borde de un campo sobre el fondo',
        variable('--color-borde-control'),
        fondo,
        CONTRASTE_GRAFICO,
      ],
      [
        'marco del foco (morado) sobre el fondo',
        variable('--color-primario'),
        fondo,
        CONTRASTE_GRAFICO,
      ],
    ];

    for (const [nombre, frente, fondo2, minimo] of pares) {
      it(`${nombre}: al menos ${minimo}:1`, () => {
        expect(contraste(frente, fondo2)).toBeGreaterThanOrEqual(minimo);
      });
    }

    it('el blanco sobre el morado claro NO llega: por eso los botones usan --color-boton', () => {
      expect(contraste(blanco, variable('--color-primario'))).toBeLessThan(CONTRASTE_TEXTO);
    });
  });
});
