import { RELOJ_ROUTES } from './reloj.routes';
import { VueltaRapidaPantalla } from './vuelta-rapida/vuelta-rapida';

/**
 * Rutas de la zona /reloj. PS-90: la de vuelta rápida (PS-79) se perdió al subir otra tarea
 * hecha sobre una copia antigua de este archivo; esta prueba avisa si vuelve a pasar.
 */
describe('RELOJ_ROUTES', () => {
  const ruta = (path: string) => RELOJ_ROUTES.find((r) => r.path === path);

  it('tiene todas las pantallas del reloj', () => {
    expect(RELOJ_ROUTES.map((r) => r.path)).toEqual([
      '',
      'elegir',
      'sombra',
      'fin',
      'vueltas',
      'entreno',
      'simulador',
      'demo',
    ]);
  });

  it('/reloj/vueltas abre el modo vuelta rápida sin pedir sesión', () => {
    expect(ruta('vueltas')?.component).toBe(VueltaRapidaPantalla);
    expect(ruta('vueltas')?.canActivate).toBeUndefined();
  });
});
