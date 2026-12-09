import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { PosicionGps } from '../modelos/punto-gps';
import { PuntoGps, Ruta } from '../modelos/ruta';
import { Sombra } from '../modelos/sombra';
import { AvisoSector } from './aviso-sector';
import { Carrera, MARGEN_SIN_LECTURAS_S, fraseSector } from './carrera';
import { Voz } from './voz';
import { Cronometro } from './cronometro';
import { Gps } from './gps';
import { PantallaEncendida } from './pantalla-encendida';

/** Grados de latitud que equivalen a `metros` hacia el norte (1° ≈ 111 195 m) */
const norte = (metros: number) => 40 + metros / 111_195;
/** Lectura del GPS a `metros` al norte de la salida */
const posicion = (metros: number): PosicionGps => ({
  latitud: norte(metros),
  longitud: -3.7,
  precision: 5,
});

describe('Carrera', () => {
  let carrera: Carrera;
  let cronometro: Cronometro;
  let lecturas: Subject<PosicionGps>;
  const pantalla = {
    activar: vi.fn(async () => undefined),
    desactivar: vi.fn(async () => undefined),
  };
  let gps: {
    iniciar: ReturnType<typeof vi.fn>;
    detener: ReturnType<typeof vi.fn>;
    posicionValida: ReturnType<typeof signal<PosicionGps | null>>;
    lecturasValidas: Subject<PosicionGps>;
  };

  // La sombra corre 200 m en línea recta en 100 s, a 2 m/s
  const puntos: PuntoGps[] = [
    { latitud: norte(0), longitud: -3.7, tiempoSegundos: 0 },
    { latitud: norte(100), longitud: -3.7, tiempoSegundos: 50 },
    { latitud: norte(200), longitud: -3.7, tiempoSegundos: 100 },
  ];
  const ruta: Ruta = { id: '1', nombre: 'Parque', fecha: '2026-11-01T10:00:00', puntos };
  const sombra: Sombra = {
    rutaId: '1',
    carreraId: null,
    tiempoTotalSegundos: 100,
    puntos,
    sectores: [],
  };

  /** Avanza el reloj `segundos` y después llega una lectura del GPS a `metros` */
  function correr(segundos: number, metros: number): void {
    vi.advanceTimersByTime(segundos * 1000);
    lecturas.next(posicion(metros));
  }

  beforeEach(() => {
    vi.useFakeTimers();
    lecturas = new Subject<PosicionGps>();
    gps = {
      iniciar: vi.fn(),
      detener: vi.fn(),
      posicionValida: signal<PosicionGps | null>(posicion(0)),
      lecturasValidas: lecturas,
    };
    pantalla.activar.mockClear();
    pantalla.desactivar.mockClear();
    TestBed.configureTestingModule({
      providers: [
        { provide: Gps, useValue: gps },
        { provide: PantallaEncendida, useValue: pantalla },
      ],
    });
    carrera = TestBed.inject(Carrera);
    cronometro = TestBed.inject(Cronometro);
  });

  afterEach(() => {
    cronometro.reiniciar();
    vi.useRealTimers();
  });

  describe('empezar y terminar (PS-44)', () => {
    it('empieza sin carrera', () => {
      expect(carrera.estado()).toBe('sin-carrera');
      expect(carrera.ruta()).toBeNull();
      expect(carrera.diferencia()).toBeNull();
    });

    it('iniciar() guarda la ruta y la sombra, enciende el GPS y arranca el cronómetro', () => {
      expect(carrera.iniciar(ruta, sombra)).toBe(true);
      expect(carrera.estado()).toBe('en-curso');
      expect(carrera.ruta()).toBe(ruta);
      expect(carrera.sombra()).toBe(sombra);
      expect(gps.iniciar).toHaveBeenCalled();
      expect(cronometro.estado()).toBe('corriendo');

      vi.advanceTimersByTime(3000);
      expect(carrera.segundos()).toBe(3);
    });

    it('no empieza otra carrera si ya hay una en curso', () => {
      carrera.iniciar(ruta, sombra);
      expect(carrera.iniciar(ruta, sombra)).toBe(false);
    });

    it('no empieza con una sombra de menos de 2 puntos', () => {
      expect(carrera.iniciar(ruta, { ...sombra, puntos: [puntos[0]] })).toBe(false);
      expect(carrera.estado()).toBe('sin-carrera');
    });

    it('terminar() para el tiempo y apaga el GPS, pero guarda los datos', () => {
      carrera.iniciar(ruta, sombra);
      vi.advanceTimersByTime(5000);
      carrera.terminar();
      vi.advanceTimersByTime(5000);

      expect(carrera.estado()).toBe('terminada');
      expect(carrera.segundos()).toBe(5);
      expect(gps.detener).toHaveBeenCalled();
      expect(carrera.ruta()).toBe(ruta);
    });

    it('descartar() lo deja todo a cero', () => {
      carrera.iniciar(ruta, sombra);
      correr(2, 5);
      carrera.descartar();

      expect(carrera.estado()).toBe('sin-carrera');
      expect(carrera.ruta()).toBeNull();
      expect(carrera.sombra()).toBeNull();
      expect(carrera.puntos()).toEqual([]);
      expect(carrera.segundos()).toBe(0);
    });

    it('después de terminar se puede empezar otra carrera desde cero', () => {
      carrera.iniciar(ruta, sombra);
      correr(4, 8);
      carrera.terminar();

      expect(carrera.iniciar(ruta, sombra)).toBe(true);
      expect(carrera.segundos()).toBe(0);
      expect(carrera.puntos().length).toBe(1);
    });
  });

  describe('cálculo en vivo (PS-45)', () => {
    it('la salida es la posición GPS al empezar, en el segundo 0', () => {
      carrera.iniciar(ruta, sombra);
      expect(carrera.puntos()).toEqual([{ latitud: norte(0), longitud: -3.7, tiempoSegundos: 0 }]);
      expect(carrera.distanciaRutaMetros()).toBeCloseTo(200, 0);
      expect(carrera.progresoTu()).toBe(0);
    });

    it('cada lectura del GPS se añade con los segundos de carrera', () => {
      carrera.iniciar(ruta, sombra);
      correr(10, 25);
      correr(10, 50);
      expect(carrera.puntos().map((p) => p.tiempoSegundos)).toEqual([0, 10, 20]);
      expect(carrera.distanciaMetros()).toBeCloseTo(50, 0);
    });

    it('no añade lecturas si no hay carrera en curso', () => {
      lecturas.next(posicion(10));
      expect(carrera.puntos()).toEqual([]);
    });

    it('si vas más rápido que la sombra, vas por delante y la diferencia es negativa', () => {
      carrera.iniciar(ruta, sombra);
      // A los 20 s llevas 60 m; la sombra pasó por los 60 m a los 30 s
      correr(20, 60);
      expect(carrera.progresoTu()).toBeCloseTo(0.3, 2);
      expect(carrera.progresoSombra()).toBeCloseTo(0.2, 2); // la sombra lleva 40 m
      expect(carrera.diferencia()).toBeCloseTo(-10, 1);
    });

    it('si vas más lento, la sombra va por delante y la diferencia es positiva', () => {
      carrera.iniciar(ruta, sombra);
      // A los 30 s llevas 40 m; la sombra pasó por los 40 m a los 20 s
      correr(30, 40);
      expect(carrera.progresoSombra()).toBeGreaterThan(carrera.progresoTu());
      expect(carrera.diferencia()).toBeCloseTo(10, 1);
    });

    it('si te quedas parado, la diferencia sigue creciendo con el tiempo', () => {
      carrera.iniciar(ruta, sombra);
      vi.advanceTimersByTime(8000);
      // PS-90: los primeros MARGEN_SIN_LECTURAS_S (2 s) sin lecturas son normales con el GPS;
      // a partir de ahí la diferencia crece con el reloj: 8 - 2 = 6 s
      expect(carrera.diferencia()).toBeCloseTo(8 - MARGEN_SIN_LECTURAS_S, 1);
      expect(carrera.progresoSombra()).toBeCloseTo(0.08, 2);
      vi.advanceTimersByTime(4000);
      expect(carrera.diferencia()).toBeCloseTo(12 - MARGEN_SIN_LECTURAS_S, 1);
    });

    it('al llegar a la meta la carrera termina sola', () => {
      carrera.iniciar(ruta, sombra);
      correr(40, 100);
      expect(carrera.estado()).toBe('en-curso');
      correr(40, 205);
      expect(carrera.estado()).toBe('terminada');
      expect(carrera.progresoTu()).toBe(1);
      // 80 s frente a los 100 s de la sombra
      expect(carrera.diferencia()).toBeCloseTo(-20, 1);
      expect(gps.detener).toHaveBeenCalled();
    });

    it('PS-62: da la meta por alcanzada aunque el GPS se quede unos metros corto', () => {
      carrera.iniciar(ruta, sombra);
      correr(40, 100);
      correr(40, 185); // a 15 m de la meta: todavía no
      expect(carrera.completada()).toBe(false);
      expect(carrera.estado()).toBe('en-curso');
      correr(5, 194); // a 6 m: dentro del margen de 10 m
      expect(carrera.completada()).toBe(true);
      expect(carrera.estado()).toBe('terminada');
    });

    it('PS-62: una carrera parada antes de la meta no está completada', () => {
      carrera.iniciar(ruta, sombra);
      correr(40, 100);
      carrera.terminar();
      expect(carrera.completada()).toBe(false);
    });

    it('no añade dos veces la misma lectura', () => {
      carrera.iniciar(ruta, sombra);
      const misma = posicion(10);
      vi.advanceTimersByTime(1000);
      lecturas.next(misma);
      lecturas.next(misma);
      expect(carrera.puntos().length).toBe(2);
    });
  });

  describe('pantalla encendida (PS-46)', () => {
    it('al empezar la carrera pide mantener la pantalla encendida', () => {
      carrera.iniciar(ruta, sombra);
      expect(pantalla.activar).toHaveBeenCalled();
    });

    it('al terminar deja que la pantalla se apague', () => {
      carrera.iniciar(ruta, sombra);
      carrera.terminar();
      expect(pantalla.desactivar).toHaveBeenCalled();
    });

    it('al llegar a la meta también la deja apagarse', () => {
      carrera.iniciar(ruta, sombra);
      correr(60, 210);
      expect(pantalla.desactivar).toHaveBeenCalled();
    });

    it('al descartar la carrera también la deja apagarse', () => {
      carrera.iniciar(ruta, sombra);
      carrera.descartar();
      expect(pantalla.desactivar).toHaveBeenCalled();
    });

    it('si no se puede empezar la carrera no la pide', () => {
      carrera.iniciar(ruta, { ...sombra, puntos: [] });
      expect(pantalla.activar).not.toHaveBeenCalled();
    });
  });
  describe('PS-90: errores del reloj', () => {
    it('la diferencia no salta entre una lectura del GPS y la siguiente', () => {
      carrera.iniciar(ruta, sombra);
      correr(20, 60);
      expect(carrera.diferencia()).toBeCloseTo(-10, 1);
      // Antes, a los 0,9 s sin lectura nueva la diferencia ya era -9,1 y bajaba de golpe después
      vi.advanceTimersByTime(900);
      expect(carrera.diferencia()).toBeCloseTo(-10, 1);
      correr(0.1, 62);
      // A los 21 s llegas a 62 m; la sombra pasó por ahí a los 31 s
      expect(carrera.diferencia()).toBeCloseTo(21 - 31, 1);
    });

    it('al terminar cada sector lanza el destello verde o rojo en una carrera de verdad', () => {
      const avisar = vi.spyOn(TestBed.inject(AvisoSector), 'avisar');
      carrera.iniciar(ruta, sombra);
      // La ruta de 3 puntos se divide en 2 sectores de 100 m; la sombra tarda 50 s en cada uno
      correr(40, 100); // sector 1 en 40 s: mejor que la sombra
      expect(avisar).toHaveBeenLastCalledWith('mejor');
      correr(60, 200); // sector 2 en 60 s: peor
      expect(avisar).toHaveBeenLastCalledWith('peor');
      expect(avisar).toHaveBeenCalledTimes(2);

      expect(
        carrera.sectoresTerminados().map((s) => [s.numero, s.tiempoCorredor, s.tiempoSombra]),
      ).toEqual([
        [1, 40, 50],
        [2, 60, 50],
      ]);
    });

    it('usa los sectores que manda el backend con la sombra si los hay', () => {
      const avisar = vi.spyOn(TestBed.inject(AvisoSector), 'avisar');
      carrera.iniciar(ruta, {
        ...sombra,
        sectores: [{ numero: 1, puntoInicio: 0, puntoFin: 2, tiempoSegundos: 100 }],
      });
      correr(40, 100);
      expect(avisar).not.toHaveBeenCalled(); // un único sector, de la salida a la meta
      correr(40, 200);
      expect(avisar).toHaveBeenCalledExactlyOnceWith('mejor');
    });

    it('sin iniciar() (como la demo) no compara sectores por su cuenta', () => {
      const avisar = vi.spyOn(TestBed.inject(AvisoSector), 'avisar');
      carrera.ruta.set(ruta);
      carrera.sombra.set(sombra);
      carrera.estado.set('en-curso');
      correr(40, 100);
      expect(avisar).not.toHaveBeenCalled();
    });

    it('descartar() olvida los sectores terminados', () => {
      carrera.iniciar(ruta, sombra);
      correr(40, 100);
      expect(carrera.sectoresTerminados().length).toBe(1);
      carrera.descartar();
      expect(carrera.sectoresTerminados()).toEqual([]);
    });
  });
  describe('PS-90: sector morado y avisos por voz', () => {
    // La sombra con sus 2 sectores de 100 m (50 s cada uno), como los manda el backend
    const conSectores = {
      ...sombra,
      sectores: [
        { numero: 1, puntoInicio: 0, puntoFin: 1, tiempoSegundos: 50 },
        { numero: 2, puntoInicio: 1, puntoFin: 2, tiempoSegundos: 100 },
      ],
    };

    it('si bates el mejor sector de todos los corredores, el destello es morado', () => {
      const avisar = vi.spyOn(TestBed.inject(AvisoSector), 'avisar');
      // El mejor sector 1 de la ruta es de 45 s y el 2 de 42 s
      carrera.iniciar(ruta, conSectores, [
        { numero: 1, tiempoSegundos: 45 },
        { numero: 2, tiempoSegundos: 42 },
      ]);
      correr(40, 100); // 40 s: más rápido que todos → morado
      expect(avisar).toHaveBeenLastCalledWith('morado');
      correr(45, 200); // 45 s: mejor que la sombra (50) pero no que el mejor (42) → verde
      expect(avisar).toHaveBeenLastCalledWith('mejor');
    });

    it('sin mejores sectores, o si no cuadran con los de la sombra, no hay morado', () => {
      const avisar = vi.spyOn(TestBed.inject(AvisoSector), 'avisar');
      // La sombra no trae sectores: la ruta se divide sola y los mejores no se pueden comparar
      carrera.iniciar(ruta, sombra, [
        { numero: 1, tiempoSegundos: 45 },
        { numero: 2, tiempoSegundos: 42 },
      ]);
      correr(40, 100);
      expect(avisar).toHaveBeenLastCalledWith('mejor');
    });

    it('dice por voz cómo ha ido cada sector y el resultado en la meta', () => {
      const decir = vi.spyOn(TestBed.inject(Voz), 'decir');
      carrera.iniciar(ruta, conSectores);
      correr(40, 100);
      expect(decir).toHaveBeenLastCalledWith('Sector 1. 10 segundos mejor que tu sombra');
      correr(60, 200);
      expect(decir).toHaveBeenCalledWith('Sector 2. 10 segundos peor que tu sombra');
      // 100 s frente a los 100 de la sombra: empate, que cuenta como ganar
      expect(decir).toHaveBeenLastCalledWith('Meta. Has ganado a tu sombra por 0 segundos');
    });

    it('si se para antes de la meta con Terminar no dice ningún resultado', () => {
      const decir = vi.spyOn(TestBed.inject(Voz), 'decir');
      carrera.iniciar(ruta, conSectores);
      correr(10, 20);
      carrera.terminar();
      expect(decir).not.toHaveBeenCalled();
    });

    it('fraseSector() redondea a décimas y dice "segundo" en singular', () => {
      const resultado = (diferencia: number) => ({
        numero: 3,
        tiempoCorredor: 50 + diferencia,
        tiempoSombra: 50,
        diferenciaSector: diferencia,
        diferenciaAcumulada: diferencia,
        color: (diferencia <= 0 ? 'verde' : 'rojo') as 'verde' | 'rojo',
      });
      expect(fraseSector(resultado(-3.24), 'mejor')).toBe(
        'Sector 3. 3,2 segundos mejor que tu sombra',
      );
      expect(fraseSector(resultado(1), 'peor')).toBe('Sector 3. 1 segundo peor que tu sombra');
      expect(fraseSector(resultado(-8), 'morado')).toBe(
        'Sector 3. Sector morado: el más rápido de la ruta',
      );
    });
  });
});
