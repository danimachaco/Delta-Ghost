import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { environment } from '../../../../environments/environment';
import { erroresInterceptor } from '../../../core/interceptores/errores-interceptor';
import { Ruta } from '../../../core/modelos/ruta';
import { RutasAmigos } from './rutas-amigos';

describe('RutasAmigos (PS-101)', () => {
  let harness: RouterTestingHarness;
  let el: HTMLElement;
  let servidor: HttpTestingController;
  const url = `${environment.apiUrl}/rutas/amigos`;

  const ruta = (id: string, nombre: string, autor: string): Ruta => ({
    id,
    nombre,
    fecha: '2026-12-01T10:00:00',
    puntos: [
      { latitud: 40.4, longitud: -3.7, tiempoSegundos: 0 },
      { latitud: 40.41, longitud: -3.7, tiempoSegundos: 600 },
    ],
    autor: { id: `u-${id}`, nombre: autor },
  });

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'app/rutas-amigos', component: RutasAmigos },
          { path: '**', children: [] },
        ]),
        provideHttpClient(withInterceptors([erroresInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    servidor = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/app/rutas-amigos', RutasAmigos);
    el = harness.routeNativeElement!;
  });

  afterEach(() => servidor.verify());

  async function responder(
    cuerpo: Ruta[] | { error: string },
    opciones?: { status: number; statusText: string },
  ) {
    servidor.expectOne(url).flush(cuerpo, opciones);
    harness.detectChanges();
    await harness.fixture.whenStable();
  }

  it('lista las rutas de tus amigos con su autor, distancia y sombra', async () => {
    await responder([ruta('5', 'Vuelta al Retiro', 'Daniel'), ruta('6', 'Casa de Campo', 'Adam')]);
    const tarjetas = [...el.querySelectorAll('.tarjeta')];
    expect(tarjetas.length).toBe(2);
    expect(tarjetas[0].querySelector('.nombre')?.textContent).toBe('Vuelta al Retiro');
    expect(tarjetas[0].querySelector('.detalle')?.textContent).toContain('de Daniel');
    expect(tarjetas[0].querySelector('.detalle')?.textContent).toContain('sombra 10:00');
    expect(el.querySelector('app-mapa-vivo')).not.toBeNull();
  });

  it('cada ruta se puede correr en el reloj o ver su ranking', async () => {
    await responder([ruta('5', 'Vuelta al Retiro', 'Daniel')]);
    const correr = el.querySelector('a.correr');
    expect(correr?.getAttribute('href')).toBe('/reloj/sombra?ruta=5');
    expect(correr?.getAttribute('aria-label')).toBe('Correr Vuelta al Retiro');
    expect(
      el.querySelector('a[aria-label="Ranking de Vuelta al Retiro"]')?.getAttribute('href'),
    ).toBe('/app/ranking/5');
  });

  it('al pulsar una ruta queda elegida para el mapa', async () => {
    await responder([ruta('5', 'Vuelta al Retiro', 'Daniel'), ruta('6', 'Casa de Campo', 'Adam')]);
    const botones = [...el.querySelectorAll<HTMLButtonElement>('button.ver')];
    expect(botones[0].getAttribute('aria-pressed')).toBe('true');
    botones[1].click();
    harness.detectChanges();
    expect(botones[1].getAttribute('aria-pressed')).toBe('true');
    expect(botones[0].getAttribute('aria-pressed')).toBe('false');
  });

  it('sin rutas de amigos invita a buscar amigos o dibujar una ruta', async () => {
    await responder([]);
    expect(el.textContent).toContain('Tus amigos todavía no tienen rutas.');
    expect(el.querySelector('a[href="/app/dibujar"]')).not.toBeNull();
    expect(el.querySelector('a[href="/app/amigos"]')).not.toBeNull();
  });

  it('si falla, lo dice y deja reintentar', async () => {
    await responder({ error: 'Error en el servidor' }, { status: 500, statusText: 'Error' });
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Error en el servidor');
    el.querySelector<HTMLButtonElement>('.aviso button')!.click();
    await responder([]);
    expect(el.textContent).toContain('Tus amigos todavía no tienen rutas.');
  });
});
