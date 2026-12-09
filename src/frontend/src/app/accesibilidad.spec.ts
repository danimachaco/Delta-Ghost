import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import axe from 'axe-core';
import { routes } from './app.routes';
import { Grafico } from './compartido/componentes/grafico/grafico';
import { authInterceptor } from './core/interceptores/auth-interceptor';
import { erroresInterceptor } from './core/interceptores/errores-interceptor';
import { PuntoGps } from './core/modelos/ruta';
import { PantallaEncendida } from './core/servicios/pantalla-encendida';
import { EstadisticasPantalla } from './zonas/app/estadisticas/estadisticas';

/**
 * PS-89: revisión automática de accesibilidad de TODAS las pantallas con axe-core, el mismo
 * motor que usan Lighthouse y las extensiones de accesibilidad de Chrome.
 *
 * Cada pantalla se abre con el router de verdad y una sesión de prueba, y las llamadas a la API
 * se responden con datos de ejemplo. axe comprueba las reglas WCAG 2.1 A y AA que se pueden ver en
 * el HTML: nombres de botones y enlaces, etiquetas de los formularios, roles ARIA, listas, tablas…
 * El contraste de colores no se puede medir aquí (jsdom no pinta la página): lo comprueba
 * `compartido/utilidades/contraste.spec.ts`.
 */

/** Chart.js necesita un canvas de verdad, que jsdom no tiene: en esta prueba se sustituye */
@Component({ selector: 'app-grafico', template: '' })
class GraficoFalso {
  readonly tipo = input('bar');
  readonly etiquetas = input<string[]>([]);
  readonly valores = input<number[]>([]);
  readonly nombreSerie = input('');
  readonly formato = input<(valor: number) => string>((v) => String(v));
  readonly descripcion = input('');
  readonly serieExtra = input<{ nombre: string; valores: number[] } | null>(null);
  readonly horizontal = input(false);
}

const puntos = (segundos: number): PuntoGps[] => [
  { latitud: 40.4, longitud: -3.7, tiempoSegundos: 0 },
  { latitud: 40.403, longitud: -3.7, tiempoSegundos: segundos / 2 },
  { latitud: 40.406, longitud: -3.7, tiempoSegundos: segundos },
];
const usuario = (id: string, nombre: string) => ({ id, nombre, email: `${id}@ejemplo.test` });
const rutas = [
  { id: '1', nombre: 'Ribera del río', fecha: '2026-11-10T09:00:00', puntos: puntos(600) },
  { id: '2', nombre: 'Circuito del parque', fecha: '2026-11-20T09:00:00', puntos: puntos(400) },
];

/** Respuesta de ejemplo para cada llamada a la API (por la parte de la URL tras /api/) */
const RESPUESTAS: Record<string, unknown> = {
  rutas,
  'rutas/1': rutas[0],
  'rutas/amigos': [{ ...rutas[0], id: '9', autor: { id: '2', nombre: 'Daniel' } }],
  'rutas/1/sombra': {
    rutaId: '1',
    tipo: 'MEJOR',
    carreraId: null,
    tiempoTotalSegundos: 600,
    puntos: puntos(600),
    sectores: [],
  },
  'rutas/1/ranking': {
    rutaId: '1',
    rutaNombre: 'Ribera del río',
    entradas: [
      {
        posicion: 1,
        usuario: { id: '2', nombre: 'Leo' },
        tiempoTotalSegundos: 580,
        fecha: '2026-11-21T09:00:00',
      },
      {
        posicion: 2,
        usuario: { id: '1', nombre: 'Corredora' },
        tiempoTotalSegundos: 600,
        fecha: '2026-11-10T09:00:00',
      },
    ],
  },
  perfil: {
    id: '1',
    nombre: 'Corredora',
    email: '1@ejemplo.test',
    username: 'corredora_1234',
    pesoKg: 60,
    alturaCm: 168,
    lema: 'Cada kilómetro cuenta',
    foto: null,
    fechaRegistro: '2026-10-14T10:00:00',
  },
  amigos: [
    { id: 'a1', usuario: usuario('2', 'Leo'), estado: 'ACEPTADA', fecha: '2026-11-01T10:00:00' },
  ],
  'amigos/solicitudes': {
    recibidas: [
      {
        id: 'a2',
        usuario: usuario('3', 'Marta'),
        estado: 'PENDIENTE',
        fecha: '2026-11-28T10:00:00',
      },
    ],
    enviadas: [
      {
        id: 'a3',
        usuario: usuario('4', 'Iker'),
        estado: 'PENDIENTE',
        fecha: '2026-11-29T10:00:00',
      },
    ],
  },
  estadisticas: {
    resumen: {
      carreras: 3,
      rutasCorridas: 2,
      distanciaTotalMetros: 2000,
      tiempoTotalSegundos: 1600,
      ritmoMedioSegundosKm: 800,
      mejorRitmoSegundosKm: 600,
      carreraMasLargaMetros: 700,
    },
    semanas: [
      { inicio: '2026-11-09', carreras: 1, distanciaMetros: 670, tiempoSegundos: 600 },
      { inicio: '2026-11-16', carreras: 2, distanciaMetros: 1330, tiempoSegundos: 1000 },
    ],
    rutas: [
      {
        rutaId: '1',
        nombre: 'Ribera del río',
        carreras: 2,
        primerTiempoSegundos: 620,
        mejorTiempoSegundos: 600,
        ultimoTiempoSegundos: 600,
        mejoraSegundos: 20,
      },
    ],
    evolucion: [
      {
        carreraId: '7',
        rutaId: '1',
        rutaNombre: 'Ribera del río',
        fecha: '2026-11-20T09:00:00',
        tiempoTotalSegundos: 600,
        distanciaMetros: 670,
        ritmoSegundosKm: 895,
      },
    ],
  },
};

/** Todas las pantallas de la app, con la dirección con la que se abren */
const PANTALLAS: [string, string][] = [
  ['Web pública', '/web'],
  ['Iniciar sesión', '/app/login'],
  ['Crear cuenta', '/app/registro'],
  ['Mis rutas', '/app'],
  ['Amigos', '/app/amigos'],
  ['Perfil', '/app/perfil'],
  ['Rutas de amigos', '/app/rutas-amigos'],
  ['Dibujar ruta', '/app/dibujar'],
  ['Entrenamientos', '/app/entrenar'],
  ['Entrenamiento en el reloj', '/reloj/entreno?id=primeros-3k'],
  ['Estadísticas', '/app/estadisticas'],
  ['Ranking', '/app/ranking/1'],
  ['GPS', '/app/gps'],
  ['Grabar ruta', '/app/grabar'],
  ['Resumen', '/app/resumen'],
  ['Reloj', '/reloj'],
  ['Elige ruta', '/reloj/elegir'],
  ['Elige sombra', '/reloj/sombra?ruta=1'],
  ['Fin de carrera', '/reloj/fin'],
  ['Vuelta rápida', '/reloj/vueltas'],
  ['Simulador', '/reloj/simulador'],
  ['Demo del reloj', '/reloj/demo'],
];

/** Reglas WCAG 2.1 A y AA; el contraste se comprueba aparte (ver arriba) */
const OPCIONES: axe.RunOptions = {
  runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
  rules: { 'color-contrast': { enabled: false } },
};

describe('Accesibilidad de todas las pantallas (PS-89)', () => {
  beforeEach(async () => {
    // Sesión de prueba: así las pantallas que piden sesión se abren
    localStorage.setItem(
      'ruta-fantasma.sesion',
      JSON.stringify({ token: 'token-de-prueba', usuario: usuario('1', 'Corredora') }),
    );
    // GPS falso: las pantallas que lo usan esperan señal sin pedir permiso
    Object.defineProperty(navigator, 'geolocation', {
      value: { watchPosition: vi.fn(() => 1), clearWatch: vi.fn() },
      configurable: true,
    });
    await TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideHttpClient(withInterceptors([authInterceptor, erroresInterceptor])),
        provideHttpClientTesting(),
        {
          provide: PantallaEncendida,
          useValue: { activar: async () => undefined, desactivar: async () => undefined },
        },
      ],
    })
      .overrideComponent(EstadisticasPantalla, {
        remove: { imports: [Grafico] },
        add: { imports: [GraficoFalso] },
      })
      .compileComponents();
  });

  afterEach(() => localStorage.removeItem('ruta-fantasma.sesion'));

  for (const [nombre, url] of PANTALLAS) {
    it(`${nombre} (${url}) cumple WCAG 2.1 AA`, async () => {
      const harness = await RouterTestingHarness.create();
      const servidor = TestBed.inject(HttpTestingController);
      await harness.navigateByUrl(url);
      // Responde a las llamadas a la API (algunas pantallas piden más datos al recibir los primeros)
      for (let ronda = 0; ronda < 3; ronda++) {
        for (const peticion of servidor.match(() => true)) {
          const ruta = peticion.request.url.replace(/^.*\/api\//, '');
          peticion.flush(RESPUESTAS[ruta] ?? []);
        }
        harness.detectChanges();
        await harness.fixture.whenStable();
      }

      const resultado = await axe.run(harness.fixture.nativeElement as HTMLElement, OPCIONES);
      const errores = resultado.violations.map(
        (v) => `${v.id}: ${v.help} → ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`,
      );
      expect(errores).toEqual([]);
    });
  }
});
