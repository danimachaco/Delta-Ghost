import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { PosicionGps } from '../modelos/punto-gps';
import { AvisoSector } from './aviso-sector';
import { Gps } from './gps';
import { PantallaEncendida } from './pantalla-encendida';
import { Voz } from './voz';
import { DISTANCIA_MINIMA_VUELTA_M } from './vuelta-rapida';
import { VueltaRapidaGps, fraseVuelta, tiempoParaDecir } from './vuelta-rapida-gps';

/** Lectura del GPS a `metros` al norte de la salida (1° de latitud ≈ 111 195 m) */
const posicion = (metros: number): PosicionGps => ({
  latitud: 40 + metros / 111_195,
  longitud: -3.7,
  precision: 5,
});

describe('VueltaRapidaGps', () => {
  let modo: VueltaRapidaGps;
  let lecturas: Subject<PosicionGps>;
  let gps: { iniciar: ReturnType<typeof vi.fn>; detener: ReturnType<typeof vi.fn> };
  const pantalla = {
    activar: vi.fn(async () => undefined),
    desactivar: vi.fn(async () => undefined),
  };
  const avisos = { avisar: vi.fn() };
  const T0 = 1_000_000;

  /**
   * Da una vuelta a la pista que dura `segundos` y empieza en `inicio` (ms): a mitad de vuelta el
   * GPS te ve a 150 m de la salida, al final justo en la línea y un segundo después ya alejándote
   * (es la lectura que confirma que has cruzado, PS-78). Devuelve la hora (ms) del cruce.
   */
  function vuelta(inicio: number, segundos: number): number {
    modo.registrar(posicion(150), inicio + (segundos / 2) * 1000);
    const fin = inicio + segundos * 1000;
    modo.registrar(posicion(0), fin);
    modo.registrar(posicion(-30), fin + 1000);
    return fin;
  }

  beforeEach(() => {
    lecturas = new Subject<PosicionGps>();
    gps = { iniciar: vi.fn(), detener: vi.fn() };
    pantalla.activar.mockClear();
    pantalla.desactivar.mockClear();
    avisos.avisar.mockClear();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: Gps,
          useValue: {
            ...gps,
            posicionValida: signal<PosicionGps | null>(posicion(0)),
            lecturasValidas: lecturas,
          },
        },
        { provide: PantallaEncendida, useValue: pantalla },
        { provide: AvisoSector, useValue: avisos },
      ],
    });
    modo = TestBed.inject(VueltaRapidaGps);
  });

  afterEach(() => modo.reiniciar());

  it('empieza parado y sin vueltas', () => {
    expect(modo.estado()).toBe('parado');
    expect(modo.vueltas()).toEqual([]);
    expect(modo.numeroVuelta()).toBe(1);
  });

  it('al empezar, la posición actual es la salida y la pantalla se mantiene encendida', () => {
    expect(modo.empezar(T0)).toBe(true);
    expect(modo.estado()).toBe('en-curso');
    expect(pantalla.activar).toHaveBeenCalled();
  });

  it('no empieza sin una posición GPS fiable', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: Gps,
          useValue: {
            iniciar: vi.fn(),
            detener: vi.fn(),
            posicionValida: signal<PosicionGps | null>(null),
            lecturasValidas: new Subject<PosicionGps>(),
          },
        },
        { provide: PantallaEncendida, useValue: pantalla },
      ],
    });
    const otro = TestBed.inject(VueltaRapidaGps);
    expect(otro.empezar(T0)).toBe(false);
    expect(otro.estado()).toBe('parado');
  });

  it('cierra una vuelta al volver a la salida después de alejarse', () => {
    modo.empezar(T0);
    vuelta(T0, 92.4);
    expect(modo.vueltas()).toEqual([
      { numero: 1, segundos: 92.4, resultado: null, diferencia: null },
    ]);
    expect(modo.numeroVuelta()).toBe(2);
    // La primera vuelta no se compara con nada: no hay destello
    expect(avisos.avisar).not.toHaveBeenCalled();
  });

  it('no cierra vuelta sin haber recorrido al menos 100 m (el GPS baila cerca de la salida)', () => {
    modo.empezar(T0);
    modo.registrar(posicion(DISTANCIA_MINIMA_VUELTA_M / 2 - 10), T0 + 30_000);
    modo.registrar(posicion(2), T0 + 60_000);
    expect(modo.vueltas()).toEqual([]);
  });

  it('el botón Vuelta cierra la vuelta a mano aunque el GPS no te vea en la salida', () => {
    modo.empezar(T0);
    modo.registrar(posicion(150), T0 + 30_000);
    expect(modo.marcarVuelta(T0 + 80_000)).toBe(true);
    expect(modo.vueltas()[0].segundos).toBe(80);
    expect(modo.numeroVuelta()).toBe(2);
  });

  it('el botón Vuelta no hace nada si no se ha empezado', () => {
    expect(modo.marcarVuelta(T0)).toBe(false);
  });

  it('dice cada vuelta por voz (PS-90)', () => {
    const decir = vi.spyOn(TestBed.inject(Voz), 'decir');
    modo.empezar(T0);
    let t = vuelta(T0, 95);
    expect(decir).toHaveBeenLastCalledWith('Vuelta 1: 1 minuto y 35 segundos.');
    t = vuelta(t, 98);
    expect(decir).toHaveBeenLastCalledWith(
      'Vuelta 2: 1 minuto y 38 segundos. 3 segundos peor que la anterior',
    );
    vuelta(t, 93);
    expect(decir).toHaveBeenLastCalledWith(
      'Vuelta 3: 1 minuto y 33 segundos. Tu vuelta más rápida',
    );
  });

  it('dice los tiempos de vuelta como se dicen en español', () => {
    expect(tiempoParaDecir(58.34)).toBe('58,3 segundos');
    expect(tiempoParaDecir(60)).toBe('1 minuto');
    expect(tiempoParaDecir(125.5)).toBe('2 minutos y 5,5 segundos');
    expect(typeof fraseVuelta).toBe('function');
  });

  it('compara cada vuelta: morado si es la mejor, verde si mejora la anterior y rojo si no', () => {
    modo.empezar(T0);
    let t = vuelta(T0, 95); // 1: 95 s
    t = vuelta(t, 98); // 2: peor que la 1 → rojo
    t = vuelta(t, 96); // 3: mejor que la 2 pero no la mejor → verde
    vuelta(t, 93); // 4: la más rápida → morado

    expect(modo.vueltas().map((v) => v.resultado)).toEqual([null, 'peor', 'mejor', 'morado']);
    expect(modo.vueltas().map((v) => v.diferencia)).toEqual([null, 3, -2, -3]);
    expect(avisos.avisar.mock.calls.map((c) => c[0])).toEqual(['peor', 'mejor', 'morado']);
    expect(modo.mejorVuelta()?.numero).toBe(4);
    expect(modo.segundosTotales()).toBe(382);
  });

  it('la vuelta siguiente empieza justo cuando se cierra la anterior', () => {
    modo.empezar(T0);
    const fin = vuelta(T0, 90);
    modo.registrar(posicion(150), fin + 40_000);
    modo.registrar(posicion(0), fin + 91_500);
    modo.registrar(posicion(-30), fin + 92_500);
    expect(modo.vueltas()[1].segundos).toBe(91.5);
  });

  it('las lecturas del GPS llegan solas desde el servicio Gps', () => {
    vi.useFakeTimers();
    vi.setSystemTime(T0);
    modo.empezar();
    vi.setSystemTime(T0 + 45_000);
    lecturas.next(posicion(150));
    vi.setSystemTime(T0 + 90_000);
    lecturas.next(posicion(0));
    vi.setSystemTime(T0 + 91_000);
    lecturas.next(posicion(-30));
    expect(modo.vueltas().length).toBe(1);
    expect(modo.vueltas()[0].segundos).toBe(90);
    vi.useRealTimers();
  });

  it('el tiempo de la vuelta actual avanza mientras corres', () => {
    vi.useFakeTimers();
    vi.setSystemTime(T0);
    modo.empezar();
    vi.advanceTimersByTime(12_400);
    expect(modo.segundosVuelta()).toBeCloseTo(12.4, 1);
    vi.useRealTimers();
  });

  it('terminar() para, apaga el GPS y la pantalla, y guarda las vueltas', () => {
    modo.empezar(T0);
    vuelta(T0, 90);
    modo.terminar();
    expect(modo.estado()).toBe('terminado');
    expect(gps.detener).toHaveBeenCalled();
    expect(pantalla.desactivar).toHaveBeenCalled();
    expect(modo.vueltas().length).toBe(1);
    // Ya no se cierran más vueltas
    modo.registrar(posicion(150), T0 + 150_000);
    modo.registrar(posicion(1), T0 + 200_000);
    expect(modo.vueltas().length).toBe(1);
  });

  it('reiniciar() lo deja todo como al principio', () => {
    modo.empezar(T0);
    vuelta(T0, 90);
    modo.terminar();
    modo.reiniciar();
    expect(modo.estado()).toBe('parado');
    expect(modo.vueltas()).toEqual([]);
  });
});
