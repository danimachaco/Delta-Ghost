import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { erroresInterceptor } from '../interceptores/errores-interceptor';
import { CarreraPendiente, CarrerasPendientes } from './carreras-pendientes';

describe('CarrerasPendientes (PS-88)', () => {
  const CLAVE = 'ruta-fantasma.carreras-pendientes';
  let servidor: HttpTestingController;

  const carrera = (rutaId: string): CarreraPendiente => ({
    rutaId,
    rutaNombre: `Ruta ${rutaId}`,
    puntos: [
      { latitud: 40.4, longitud: -3.7, tiempoSegundos: 0 },
      { latitud: 40.41, longitud: -3.7, tiempoSegundos: 600 },
    ],
    fecha: '2026-12-09T10:00:00.000Z',
  });

  /** Crea el servicio con sesión iniciada (o sin ella) */
  function crear(conSesion = true): CarrerasPendientes {
    if (conSesion) {
      localStorage.setItem(
        'ruta-fantasma.sesion',
        JSON.stringify({ token: 't', usuario: { id: '1', nombre: 'A', email: 'a@ejemplo.test' } }),
      );
    }
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([erroresInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    servidor = TestBed.inject(HttpTestingController);
    return TestBed.inject(CarrerasPendientes);
  }

  const url = (rutaId: string) => `${environment.apiUrl}/rutas/${rutaId}/carreras`;

  beforeEach(() => localStorage.clear());
  afterEach(() => {
    servidor.verify();
    localStorage.clear();
  });

  it('guarda la carrera en el móvil y la recuerda en la siguiente visita', () => {
    const pendientes = crear(false);
    pendientes.guardar(carrera('7'));
    expect(pendientes.pendientes().length).toBe(1);
    expect(JSON.parse(localStorage.getItem(CLAVE)!)).toHaveLength(1);
  });

  it('las envía una detrás de otra y las borra al llegar al servidor', () => {
    localStorage.setItem(CLAVE, JSON.stringify([carrera('7'), carrera('8')]));
    const pendientes = crear();
    pendientes.enviar();
    servidor.expectOne(url('7')).flush({ id: '1', mejorMarca: false });
    servidor.expectOne(url('8')).flush({ id: '2', mejorMarca: true });
    expect(pendientes.pendientes()).toEqual([]);
    expect(localStorage.getItem(CLAVE)).toBeNull();
  });

  it('sin conexión las deja para más tarde', () => {
    localStorage.setItem(CLAVE, JSON.stringify([carrera('7')]));
    const pendientes = crear();
    pendientes.enviar();
    servidor.expectOne(url('7')).error(new ProgressEvent('error'), { status: 0 });
    expect(pendientes.pendientes().length).toBe(1);
    // Al volver la conexión se intenta otra vez
    pendientes.enviar();
    servidor.expectOne(url('7')).flush({ id: '1', mejorMarca: false });
    expect(pendientes.pendientes()).toEqual([]);
  });

  it('descarta una carrera que el servidor rechaza por estar mal (no se arreglaría repitiendo)', () => {
    localStorage.setItem(CLAVE, JSON.stringify([carrera('7'), carrera('8')]));
    const pendientes = crear();
    pendientes.enviar();
    servidor
      .expectOne(url('7'))
      .flush({ error: 'La ruta no existe' }, { status: 404, statusText: 'Not Found' });
    servidor.expectOne(url('8')).flush({ id: '2', mejorMarca: false });
    expect(pendientes.pendientes()).toEqual([]);
  });

  it('sin sesión no intenta enviar nada', () => {
    localStorage.setItem(CLAVE, JSON.stringify([carrera('7')]));
    const pendientes = crear(false);
    pendientes.enviar();
    servidor.expectNone(url('7'));
    expect(pendientes.pendientes().length).toBe(1);
  });

  it('iniciar() envía lo pendiente y vuelve a intentarlo cuando vuelve la conexión', () => {
    localStorage.setItem(CLAVE, JSON.stringify([carrera('7')]));
    const pendientes = crear();
    pendientes.iniciar();
    servidor.expectOne(url('7')).error(new ProgressEvent('error'), { status: 0 });
    window.dispatchEvent(new Event('online'));
    servidor.expectOne(url('7')).flush({ id: '1', mejorMarca: false });
    expect(pendientes.pendientes()).toEqual([]);
  });
});
