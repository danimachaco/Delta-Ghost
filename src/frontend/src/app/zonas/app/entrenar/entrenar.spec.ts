import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Entrenamientos } from '../../../core/servicios/entrenamientos';
import { EntrenarPantalla } from './entrenar';

describe('EntrenarPantalla (PS-102)', () => {
  let harness: RouterTestingHarness;
  let el: HTMLElement;

  beforeEach(async () => {
    localStorage.removeItem('ruta-fantasma.entrenamientos');
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'app/entrenar', component: EntrenarPantalla },
          { path: '**', children: [] },
        ]),
      ],
    });
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/app/entrenar', EntrenarPantalla);
    el = harness.routeNativeElement!;
  });

  afterEach(() => localStorage.removeItem('ruta-fantasma.entrenamientos'));

  async function actualizar(): Promise<void> {
    harness.detectChanges();
    await harness.fixture.whenStable();
  }

  const escribir = async (selector: string, valor: string, evento = 'input') => {
    const campo = el.querySelector<HTMLInputElement | HTMLSelectElement>(selector)!;
    campo.value = valor;
    campo.dispatchEvent(new Event(evento));
    await actualizar();
  };

  it('enseña los entrenamientos para principiantes con su barra de tramos', () => {
    const tarjetas = [...el.querySelectorAll('.tarjeta')];
    expect(tarjetas.length).toBe(5);
    expect(tarjetas[0].querySelector('h3')?.textContent).toBe('Mis primeros 3 km');
    expect(tarjetas[0].querySelectorAll('.segmento').length).toBe(2);
    expect(tarjetas[0].querySelector('.datos')?.textContent).toContain('3,0 km · 2 tramos');
  });

  it('cada entrenamiento se empieza en el reloj', () => {
    const enlace = el.querySelector('a[aria-label="Empezar Mis primeros 3 km en el reloj"]');
    expect(enlace?.getAttribute('href')).toBe('/reloj/entreno?id=primeros-3k');
  });

  it('se puede crear un entrenamiento por tramos y queda guardado', async () => {
    el.querySelector<HTMLButtonElement>('.crear')!.click();
    await actualizar();
    // Por defecto propone "2 km suaves y 1 apretando"
    expect(el.querySelectorAll('.fila-tramo').length).toBe(2);
    await escribir('#nombre-entreno', 'Mi progresivo');
    await escribir('select[name="ritmo1"]', '360', 'change');
    el.querySelector<HTMLButtonElement>('.anadir')!.click();
    await actualizar();
    await escribir('input[name="km2"]', '0.5');
    expect(el.querySelector('[aria-live="polite"]')?.textContent).toContain('3,5 km');

    el.querySelector<HTMLButtonElement>('.creador button[type="submit"]')!.click();
    await actualizar();
    const propio = TestBed.inject(Entrenamientos).propios()[0];
    expect(propio.nombre).toBe('Mi progresivo');
    expect(propio.tramos.map((t) => [t.metros, t.ritmoSegundosKm])).toEqual([
      [2000, 420],
      [1000, 360],
      [500, 420],
    ]);
    expect(propio.tramos[2].nombre).toBe('Tramo 3');
    expect(el.querySelectorAll('.tarjeta').length).toBe(6);
    expect(el.querySelector('.creador')).toBeNull();
  });

  it('sin nombre no guarda y lo dice', async () => {
    el.querySelector<HTMLButtonElement>('.crear')!.click();
    await actualizar();
    el.querySelector<HTMLButtonElement>('.creador button[type="submit"]')!.click();
    await actualizar();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Ponle un nombre');
    expect(TestBed.inject(Entrenamientos).propios()).toEqual([]);
  });

  it('tus entrenamientos se pueden borrar', async () => {
    TestBed.inject(Entrenamientos).guardar({
      nombre: 'Viejo',
      descripcion: '',
      tramos: [{ metros: 1000, ritmoSegundosKm: 400, nombre: 'Uno' }],
    });
    await actualizar();
    el.querySelector<HTMLButtonElement>('button[aria-label="Borrar Viejo"]')!.click();
    await actualizar();
    expect(el.querySelectorAll('.tarjeta').length).toBe(5);
  });
});
