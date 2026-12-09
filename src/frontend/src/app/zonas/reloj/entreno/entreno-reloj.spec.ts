import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Cronometro } from '../../../core/servicios/cronometro';
import { Entrenamientos } from '../../../core/servicios/entrenamientos';
import { PantallaEncendida } from '../../../core/servicios/pantalla-encendida';
import { Voz } from '../../../core/servicios/voz';
import { EntrenoReloj } from './entreno-reloj';

describe('EntrenoReloj (PS-102)', () => {
  let harness: RouterTestingHarness;
  let el: HTMLElement;
  let exito: (p: unknown) => void;
  const T0 = 1_000_000;
  const geo = {
    watchPosition: vi.fn((ok: (p: unknown) => void) => {
      exito = ok;
      return 4;
    }),
    clearWatch: vi.fn(),
  };
  const voz = { disponible: true, activa: signal(true), decir: vi.fn(), cambiar: vi.fn() };
  /** Cronómetro falso: el tiempo lo marca la prueba */
  const milisegundos = signal(0);
  const cronometro = {
    milisegundos,
    segundos: computed(() => Math.floor(milisegundos() / 1000)),
    iniciar: vi.fn(),
    pausar: vi.fn(),
    reiniciar: vi.fn(),
  };

  /** Lectura del GPS a `metros` al norte de la salida, `segundos` después de salir */
  function correr(metros: number, segundos: number): void {
    milisegundos.set(segundos * 1000);
    exito({
      coords: { latitude: 40 + metros / 111_195, longitude: -3.7, accuracy: 5 },
      timestamp: T0 + segundos * 1000,
    });
  }

  async function actualizar(): Promise<void> {
    harness.detectChanges();
    await harness.fixture.whenStable();
  }

  const texto = (selector: string) =>
    el.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim();

  async function abrir(id: string): Promise<void> {
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(`/reloj/entreno?id=${id}`, EntrenoReloj);
    el = harness.routeNativeElement!;
  }

  /** Abre un entrenamiento de 2 tramos de 200 m y empieza con señal GPS */
  async function empezar(ritmos = [300, 300]): Promise<void> {
    const id = TestBed.inject(Entrenamientos).guardar({
      nombre: 'Prueba',
      descripcion: '',
      tramos: [
        { metros: 200, ritmoSegundosKm: ritmos[0], nombre: 'Suave' },
        { metros: 200, ritmoSegundosKm: ritmos[1], nombre: '¡Aprieta!' },
      ],
    });
    await abrir(id);
    correr(0, 0);
    await actualizar();
    el.querySelector<HTMLButtonElement>('.boton')!.click();
    await actualizar();
  }

  /** Corre de `desde` a `hasta` metros a 5:00 /km, con una lectura cada 10 m */
  async function tramoA5(desde: number, hasta: number): Promise<void> {
    for (let m = desde + 10; m <= hasta; m += 10) correr(m, m * 0.3);
    await actualizar();
  }

  beforeEach(() => {
    voz.decir.mockClear();
    milisegundos.set(0);
    localStorage.removeItem('ruta-fantasma.entrenamientos');
    Object.defineProperty(navigator, 'geolocation', { value: geo, configurable: true });
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'reloj/entreno', component: EntrenoReloj },
          { path: '**', children: [] },
        ]),
        { provide: Voz, useValue: voz },
        {
          provide: PantallaEncendida,
          useValue: {
            activar: vi.fn(async () => undefined),
            desactivar: vi.fn(async () => undefined),
          },
        },
      ],
    });
    TestBed.overrideComponent(EntrenoReloj, {
      set: { providers: [{ provide: Cronometro, useValue: cronometro }] },
    });
  });

  afterEach(() => localStorage.removeItem('ruta-fantasma.entrenamientos'));

  it('antes de salir enseña el entrenamiento y espera a la señal GPS', async () => {
    await abrir('primeros-3k');
    expect(texto('.titulo')).toBe('Mis primeros 3 km');
    expect(texto('.explicacion')).toBe('2 tramos · 3,0 km');
    expect(texto('.aviso-inicio')).toBe('Buscando señal GPS…');
    expect(el.querySelector<HTMLButtonElement>('.boton')!.disabled).toBe(true);
    correr(0, 0);
    await actualizar();
    expect(el.querySelector<HTMLButtonElement>('.boton')!.disabled).toBe(false);
  });

  it('un entrenamiento que no existe lo dice', async () => {
    await abrir('no-existe');
    expect(el.textContent).toContain('No encuentro ese entrenamiento');
  });

  it('al salir dice el primer tramo por voz y enseña tramo, ritmo y lo que falta', async () => {
    await empezar();
    expect(voz.decir).toHaveBeenCalledWith(expect.stringContaining('Tramo 1: Suave'));
    expect(texto('.etiqueta')).toBe('Tramo 1/2 · Suave');
    await tramoA5(0, 100);
    expect(texto('.ritmo')).toBe('5:00');
    expect(texto('.estado-ritmo')).toBe('✅ En ritmo');
    expect(texto('.pie')).toContain('faltan 100 m');
    expect(el.querySelector('.esfera')?.classList).toContain('estado-bien');
  });

  it('si vas más lento que el objetivo te dice que aceleres', async () => {
    await empezar([240, 240]); // objetivo 4:00 /km y vas a 5:00
    await tramoA5(0, 100);
    expect(texto('.estado-ritmo')).toBe('⏫ Acelera');
    expect(voz.decir).toHaveBeenCalledWith(expect.stringContaining('Acelera'));
    expect(el.querySelector('.esfera')?.classList).toContain('estado-lento');
  });

  it('al pasar al siguiente tramo lo anuncia y al acabar el último termina solo', async () => {
    await empezar([300, 240]);
    await tramoA5(0, 210);
    expect(texto('.etiqueta')).toBe('Tramo 2/2 · ¡Aprieta!');
    expect(voz.decir).toHaveBeenCalledWith(expect.stringContaining('Tramo 2: ¡Aprieta!'));
    await tramoA5(210, 410);
    expect(texto('.titulo')).toContain('¡Hecho!');
    expect(texto('.explicacion')).toContain('1 de 2 tramos en ritmo');
    const filas = [...el.querySelectorAll('.resultados li')];
    expect(filas.length).toBe(2);
    expect(filas[0].classList).toContain('cumplido');
    expect(filas[1].classList).not.toContain('cumplido');
    expect(voz.decir).toHaveBeenLastCalledWith(expect.stringContaining('Entrenamiento terminado'));
    expect(cronometro.pausar).toHaveBeenCalled();
  });

  it('se puede terminar antes y cuenta el tramo a medias', async () => {
    await empezar();
    await tramoA5(0, 120);
    el.querySelector<HTMLButtonElement>('.terminar')!.click();
    await actualizar();
    expect(el.querySelectorAll('.resultados li').length).toBe(1);
  });
});
