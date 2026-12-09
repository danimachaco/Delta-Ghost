import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { environment } from '../../../../environments/environment';
import { erroresInterceptor } from '../../../core/interceptores/errores-interceptor';
import { NuevaRuta } from '../../../core/modelos/ruta';
import { DibujarRuta } from './dibujar-ruta';

describe('DibujarRuta (PS-101)', () => {
  let harness: RouterTestingHarness;
  let el: HTMLElement;
  let servidor: HttpTestingController;
  let exito: (p: unknown) => void;
  const geolocalizacion = {
    watchPosition: vi.fn((ok: (p: unknown) => void) => {
      exito = ok;
      return 3;
    }),
    clearWatch: vi.fn(),
  };

  beforeEach(async () => {
    geolocalizacion.clearWatch.mockClear();
    Object.defineProperty(navigator, 'geolocation', { value: geolocalizacion, configurable: true });
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'app/dibujar', component: DibujarRuta },
          { path: '**', children: [] },
        ]),
        provideHttpClient(withInterceptors([erroresInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    servidor = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/app/dibujar', DibujarRuta);
    el = harness.routeNativeElement!;
  });

  afterEach(() => servidor.verify());

  async function actualizar(): Promise<void> {
    harness.detectChanges();
    await harness.fixture.whenStable();
  }

  /** Toca el mapa a `metros` al norte de la salida */
  async function tocar(metros: number): Promise<void> {
    harness.fixture.debugElement
      .query(By.css('app-mapa-vivo'))
      .triggerEventHandler('toque', { latitud: 40.4 + metros / 111_195, longitud: -3.7 });
    await actualizar();
  }

  const guardarYCorrer = () => el.querySelector<HTMLButtonElement>('button[type="submit"]')!;

  async function escribirNombre(nombre: string): Promise<void> {
    const campo = el.querySelector<HTMLInputElement>('#nombre-ruta')!;
    campo.value = nombre;
    campo.dispatchEvent(new Event('input'));
    await actualizar();
  }

  it('cada toque del mapa añade una marca y suma la distancia', async () => {
    expect(guardarYCorrer().disabled).toBe(true);
    await tocar(0);
    await tocar(500);
    expect(el.querySelector('.cifras')?.textContent).toContain('2 marcas');
    expect(el.querySelector('.cifras')?.textContent).toContain('0,50 km');
    expect(guardarYCorrer().disabled).toBe(false);
  });

  it('una ruta demasiado corta no se puede guardar y dice por qué', async () => {
    await tocar(0);
    await tocar(50);
    expect(guardarYCorrer().disabled).toBe(true);
    expect(el.textContent).toContain('al menos 200 m');
  });

  it('deshacer quita la última marca y borrar las quita todas', async () => {
    await tocar(0);
    await tocar(300);
    await tocar(600);
    el.querySelectorAll<HTMLButtonElement>('.herramienta')[0].click();
    await actualizar();
    expect(el.querySelector('.cifras')?.textContent).toContain('2 marcas');
    el.querySelectorAll<HTMLButtonElement>('.herramienta')[1].click();
    await actualizar();
    expect(el.querySelector('.cifras')?.textContent).toContain('0 marcas');
  });

  it('calcula cuánto tardará tu sombra al ritmo elegido (6:00 /km por defecto)', async () => {
    await tocar(0);
    await tocar(1000);
    expect(el.querySelector('.pista')?.textContent).toContain('6:00');
  });

  it('sin nombre avisa; con nombre guarda la ruta al ritmo elegido y abre Elige sombra', async () => {
    await tocar(0);
    await tocar(1000);
    guardarYCorrer().click();
    await actualizar();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Ponle un nombre');

    await escribirNombre('  Recta del río  ');
    guardarYCorrer().click();
    const peticion = servidor.expectOne({ method: 'POST', url: `${environment.apiUrl}/rutas` });
    const cuerpo = peticion.request.body as NuevaRuta;
    expect(cuerpo.nombre).toBe('Recta del río');
    expect(cuerpo.puntos.length).toBeGreaterThan(40);
    expect(cuerpo.puntos.at(-1)!.tiempoSegundos).toBe(360);
    peticion.flush({ id: '42', nombre: 'Recta del río', fecha: '2026-12-09T10:00:00', puntos: [] });
    await actualizar();
    expect(TestBed.inject(Router).url).toBe('/reloj/sombra?ruta=42');
  });

  it('si el servidor falla, enseña el error', async () => {
    await tocar(0);
    await tocar(400);
    await escribirNombre('Ruta');
    el.querySelector<HTMLButtonElement>('.boton.secundario')!.click();
    servidor
      .expectOne(`${environment.apiUrl}/rutas`)
      .flush({ error: 'El nombre es obligatorio' }, { status: 400, statusText: 'Bad Request' });
    await actualizar();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('El nombre es obligatorio');
  });

  it('centra el mapa donde estás y apaga el GPS en cuanto lo sabe', async () => {
    exito({ coords: { latitude: 40.4, longitude: -3.7, accuracy: 8 }, timestamp: 1000 });
    await actualizar();
    expect(geolocalizacion.clearWatch).toHaveBeenCalled();
  });
});
