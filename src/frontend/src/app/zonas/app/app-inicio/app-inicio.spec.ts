import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AppInicio } from './app-inicio';

describe('AppInicio', () => {
  let fixture: ComponentFixture<AppInicio>;

  async function crear(): Promise<HTMLElement> {
    await TestBed.configureTestingModule({
      imports: [AppInicio],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(AppInicio);
    await fixture.whenStable();
    return fixture.nativeElement;
  }

  beforeEach(() => localStorage.clear());

  it('sin sesión muestra el enlace para entrar', async () => {
    const el = await crear();
    expect(el.querySelector('a[href="/app/login"]')?.textContent).toContain('Entrar');
  });

  it('con sesión permite salir con un botón que dice de quién es la sesión', async () => {
    localStorage.setItem(
      'ruta-fantasma.sesion',
      JSON.stringify({ token: 't', usuario: { id: '1', nombre: 'Asier', email: 'a@a.es' } }),
    );
    const el = await crear();
    const salir = el.querySelector<HTMLButtonElement>(
      'button[aria-label="Salir (sesión de Asier)"]',
    )!;
    expect(salir).toBeTruthy();

    salir.click();
    await fixture.whenStable();
    expect(el.querySelector('a[href="/app/login"]')).toBeTruthy();
  });

  it('PS-88: el título de la cabecera es el de la pantalla activa', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: 'app',
            component: AppInicio,
            children: [
              { path: '', children: [], data: { titulo: 'Mis rutas' } },
              { path: 'amigos', children: [], data: { titulo: 'Amigos' } },
            ],
          },
        ]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/app/amigos', AppInicio);
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Amigos');
    await harness.navigateByUrl('/app', AppInicio);
    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe('Mis rutas');
  });
  it('PS-92: el menú inferior tiene iconos con su nombre y Correr en el centro', async () => {
    const el = await crear();
    const enlaces = [...el.querySelectorAll<HTMLAnchorElement>('.menu-inferior a')];
    expect(enlaces.map((a) => a.textContent?.trim())).toEqual([
      'Rutas',
      'Grabar',
      'Correr',
      'Amigos',
      'Datos',
      'Perfil',
    ]);
    // Cada uno con su icono, y Correr con el botón redondo destacado
    expect(enlaces.every((a) => a.querySelector('app-icono svg'))).toBe(true);
    expect(enlaces[2].getAttribute('href')).toBe('/reloj/elegir');
    expect(enlaces[2].querySelector('.boton-correr')).toBeTruthy();
  });

  it('PS-92: los accesos de la cabecera son iconos con nombre para los lectores de pantalla', async () => {
    const el = await crear();
    const nombres = [...el.querySelectorAll('.acciones a.accion')].map((a) =>
      a.getAttribute('aria-label'),
    );
    expect(nombres).toEqual(['Reloj', 'GPS', 'Web de Ruta Fantasma']);
  });
});
