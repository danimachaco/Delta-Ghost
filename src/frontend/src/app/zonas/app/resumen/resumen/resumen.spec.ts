import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Carrera } from '../../../../core/modelos/carrera';
import { CARRERA_EJEMPLO } from '../../../../core/servicios/carrera-ejemplo';
import { CarreraService } from '../../../../core/servicios/carreras';
import { Resumen } from './resumen';

describe('Resumen', () => {
  let fixture: ComponentFixture<Resumen>;

  async function crear(): Promise<HTMLElement> {
    fixture = TestBed.createComponent(Resumen);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Resumen],
      providers: [provideRouter([])],
    }).compileComponents();
    // Hay una carrera terminada (en la app real la guarda el reloj al pulsar "Ver resumen")
    TestBed.inject(CarreraService).finalizar(CARRERA_EJEMPLO);
  });

  it('se crea', async () => {
    await crear();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('muestra el tiempo total y la diferencia final', async () => {
    const el = await crear();
    expect(el.querySelector('.total .tiempo')?.textContent).toBe('12:44');
    expect(el.querySelector('.total .diferencia')?.textContent).toBe('-6,4 s');
  });

  it('lista los sectores con su tiempo y si fueron mejores o peores', async () => {
    const el = await crear();
    const filas = el.querySelectorAll('.sectores li');
    expect(filas.length).toBe(5);
    expect(filas[0].classList).toContain('mejor');
    expect(filas[2].classList).toContain('peor'); // el sector 3 fue más lento
    expect(filas[0].querySelector('.tiempo-sector')?.textContent).toBe('02:28');
  });

  it('si bate a la sombra, avisa de que será la nueva sombra', async () => {
    const el = await crear();
    expect(el.querySelector('.mensaje-mejor')?.textContent).toContain('nueva sombra');
  });

  it('si no bate a la sombra, no lo dice', async () => {
    const lenta: Carrera = {
      rutaNombre: 'Lenta',
      sectores: [{ indice: 1, tiempoSegundos: 160, sombraSegundos: 150 }],
    };
    TestBed.inject(CarreraService).finalizar(lenta);
    const el = await crear();
    expect(el.querySelector('.mensaje-mejor')).toBeNull();
    expect(el.querySelector('.total')?.classList).toContain('peor');
    expect(el.querySelector('.total .diferencia')?.textContent).toBe('+10,0 s');
  });

  it('PS-88: sin carrera terminada no enseña datos inventados y invita a correr', async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [Resumen],
      providers: [provideRouter([])],
    }).compileComponents();
    const el = await crear();
    expect(el.querySelector('.total')).toBeNull();
    expect(el.textContent).toContain('Todavía no has terminado ninguna carrera');
    expect(el.querySelector('a[href="/reloj/elegir"]')).toBeTruthy();
  });
  it('PS-88: enseña la distancia de verdad de la ruta (no 500 m por sector)', async () => {
    TestBed.inject(CarreraService).finalizar({ ...CARRERA_EJEMPLO, distanciaMetros: 1234 });
    const el = await crear();
    expect(el.querySelector('.total .etiqueta')?.textContent).toContain('1,2 km');
  });

  it('PS-88: compara en un gráfico tus sectores con los de la sombra', async () => {
    const el = await crear();
    const grafico = el.querySelector('app-grafico');
    expect(grafico).not.toBeNull();
    expect(el.textContent).toContain('Tú frente a tu sombra');
    expect(grafico?.querySelector('canvas')?.getAttribute('aria-label')).toContain(
      'sector 1, tú 02:28 y la sombra 02:30',
    );
  });
  describe('PS-98: resumen al estilo de Strava', () => {
    const recorrido = [
      { latitud: 40, longitud: -3.7, tiempoSegundos: 0, altitud: 600 },
      { latitud: 40 + 1000 / 111_195, longitud: -3.7, tiempoSegundos: 300, altitud: 612 },
      { latitud: 40 + 2000 / 111_195, longitud: -3.7, tiempoSegundos: 640, altitud: 605 },
    ];

    async function conRecorrido(): Promise<HTMLElement> {
      TestBed.inject(CarreraService).finalizar({
        ...CARRERA_EJEMPLO,
        distanciaMetros: 2000,
        recorrido,
        tiempoTotalSegundos: 640,
        fecha: '2026-12-09T18:30:00',
      });
      return crear();
    }

    it('enseña las cifras: distancia, tiempo, ritmo, velocidad, desnivel y sectores ganados', async () => {
      const el = await conRecorrido();
      const cifras = [...el.querySelectorAll('.cifra')].map(
        (c) => `${c.querySelector('dt')?.textContent}: ${c.querySelector('dd')?.textContent}`,
      );
      expect(cifras).toEqual([
        'Distancia: 2,0 km',
        'Tiempo: 10:40',
        'Ritmo medio: 5:20 /km',
        'Velocidad media: 11,3 km/h',
        'Desnivel +: 12 m',
        'Sectores ganados: 4 de 5',
      ]);
      expect(el.querySelector('.actividad')?.textContent).toContain('miércoles, 9 de diciembre · 18:30');
    });

    it('enseña los parciales por km y marca el más rápido con 🔥', async () => {
      const el = await conRecorrido();
      const filas = [...el.querySelectorAll('.parciales li')];
      expect(filas.length).toBe(2);
      expect(filas[0].querySelector('.ritmo-parcial')?.textContent).toContain('5:00 /km');
      expect(filas[0].classList).toContain('rapido');
      expect(filas[1].querySelector('.ritmo-parcial')?.textContent).toContain('5:40 /km');
    });

    it('dibuja el mapa con tu línea y el perfil de altura', async () => {
      const el = await conRecorrido();
      expect(el.querySelector('app-mapa-vivo')).not.toBeNull();
      expect(el.textContent).toContain('Perfil de altura');
      expect(el.querySelector('.desnivel')?.textContent).toContain('+12 m');
    });

    it('una carrera sin recorrido (antigua) no enseña parciales ni perfil', async () => {
      const el = await crear();
      expect(el.querySelector('.parciales')).toBeNull();
      expect(el.textContent).not.toContain('Perfil de altura');
    });
  });
});
