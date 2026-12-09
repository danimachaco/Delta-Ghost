import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SimulacionCarrera } from './simulacion-carrera';

describe('SimulacionCarrera (PS-103)', () => {
  let fixture: ComponentFixture<SimulacionCarrera>;
  let el: HTMLElement;

  beforeEach(async () => {
    vi.useFakeTimers();
    await TestBed.configureTestingModule({ imports: [SimulacionCarrera] }).compileComponents();
    fixture = TestBed.createComponent(SimulacionCarrera);
    el = fixture.nativeElement;
    fixture.detectChanges();
  });

  afterEach(() => vi.useRealTimers());

  const texto = (selector: string) =>
    el.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim();
  const boton = (contiene: string) =>
    [...el.querySelectorAll<HTMLButtonElement>('button')].find((b) =>
      b.textContent?.includes(contiene),
    )!;

  function pasar(ms: number): void {
    vi.advanceTimersByTime(ms);
    fixture.detectChanges();
  }

  it('empieza parada en la salida con los tres sectores sin cerrar', () => {
    expect(texto('.tiempo')).toBe('0:00');
    expect(texto('.km')).toBe('km 0,00');
    expect(el.querySelectorAll('.sector.pendiente').length).toBe(3);
    expect(boton('Empezar la carrera')).toBeTruthy();
  });

  it('al empezar avanza el tiempo y se puede pausar', () => {
    boton('Empezar').click();
    pasar(2000); // 2 s a x30 = 1 minuto de carrera
    expect(texto('.tiempo')).toBe('1:00');
    boton('Pausa').click();
    fixture.detectChanges();
    pasar(2000);
    expect(texto('.tiempo')).toBe('1:00');
    expect(boton('Seguir')).toBeTruthy();
  });

  it('colorea cada sector al cerrarlo y al llegar a meta enseña el resumen', () => {
    el.querySelectorAll<HTMLButtonElement>('.velocidad')[2].click(); // x60
    fixture.detectChanges();
    boton('Empezar').click();
    pasar(12_000); // 12 minutos: ya ha cerrado el primer sector
    expect(el.querySelector('.sector')?.classList).toContain('mejor');
    pasar(60_000);
    expect([...el.querySelectorAll('.sector')].map((s) => s.classList[1])).toEqual([
      'mejor',
      'peor',
      'morado',
    ]);
    expect(texto('#titulo-resumen')).toContain('¡Carrera terminada!');
    expect(texto('.diferencia-final')).toMatch(/^-\d+,\d s/);
    expect(texto('.mensaje')).toContain('¡Has batido a tu sombra!');
    expect(el.querySelectorAll('.cifras div').length).toBe(5);
  });

  it('la velocidad elegida se marca con aria-pressed', () => {
    const botones = el.querySelectorAll<HTMLButtonElement>('.velocidad');
    expect(botones[1].getAttribute('aria-pressed')).toBe('true');
    botones[0].click();
    fixture.detectChanges();
    expect(botones[0].getAttribute('aria-pressed')).toBe('true');
  });
});
