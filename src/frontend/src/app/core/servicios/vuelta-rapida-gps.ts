import { DestroyRef, Service, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ResultadoAviso } from '../modelos/aviso';
import { PosicionGps } from '../modelos/punto-gps';
import { Vuelta } from '../modelos/vuelta';
import { AvisoSector } from './aviso-sector';
import { Gps } from './gps';
import { PantallaEncendida } from './pantalla-encendida';
import { Voz, cuantosSegundos, segundosParaDecir } from './voz';
import { ModoVueltaRapida } from './vuelta-rapida';

/** Fases del modo vuelta rápida */
export type EstadoVueltaRapidaGps = 'parado' | 'en-curso' | 'terminado';

/** Una vuelta terminada, tal y como la enseña la pantalla del reloj */
export interface VueltaGps {
  numero: number;
  /** Tiempo de la vuelta en segundos (con décimas) */
  segundos: number;
  /**
   * Cómo ha ido comparada con las anteriores: 'morado' si es tu vuelta más rápida hasta ahora,
   * 'mejor' si mejora la anterior y 'peor' si no. La primera vuelta no se compara (null).
   */
  resultado: ResultadoAviso | null;
  /** Segundos de diferencia con la vuelta anterior (negativo = más rápida), o null en la primera */
  diferencia: number | null;
}

/**
 * Modo vuelta rápida para correr en pista (PS-79, historia PS-77): **cada vuelta es un sector**.
 *
 * Desde la PS-79 (unificación) la detección de las vueltas es la de la PS-78 (`ModoVueltaRapida`,
 * de Adam): una vuelta se cierra al volver a menos de 20 m de la salida después de recorrer al menos
 * 100 m, y el momento exacto del cruce de la línea se calcula entre la lectura más cercana y la
 * siguiente. Este servicio pone alrededor lo que necesita el reloj:
 *  - escucha el GPS (lecturas filtradas, PS-32) y lleva su propio reloj (Date.now), para no
 *    mezclarse con una carrera contra la sombra;
 *  - lanza el destello (PS-49/68) y dice la vuelta por voz (PS-90);
 *  - mantiene la pantalla encendida mientras se corre (PS-46);
 *  - permite cerrar la vuelta a mano con el botón "Vuelta" (pista cubierta o GPS sin señal).
 */
@Service()
export class VueltaRapidaGps {
  private readonly gps = inject(Gps);
  private readonly avisos = inject(AvisoSector);
  private readonly pantalla = inject(PantallaEncendida);
  private readonly voz = inject(Voz);

  readonly estado = signal<EstadoVueltaRapidaGps>('parado');
  /** Vueltas terminadas, de la primera a la última */
  readonly vueltas = signal<VueltaGps[]>([]);

  /** Detección de las vueltas (PS-78) */
  private modo: ModoVueltaRapida | null = null;
  /** Hora (ms) a la que se pulsó Empezar: los segundos de sesión se cuentan desde aquí */
  private inicio = 0;
  /** Última posición conocida, para cerrar la vuelta a mano */
  private ultimaPosicion: PosicionGps | null = null;

  /** Hora actual (ms); se refresca varias veces por segundo mientras se corre */
  private readonly ahora = signal(Date.now());
  /** Hora (ms) a la que empezó la vuelta actual */
  private readonly inicioVuelta = signal(0);
  private refresco: ReturnType<typeof setInterval> | null = null;

  /** Número de la vuelta que estás corriendo (1, 2, 3…) */
  readonly numeroVuelta = computed(() => this.vueltas().length + 1);

  /** Segundos que llevas en la vuelta actual */
  readonly segundosVuelta = computed(() =>
    this.estado() === 'en-curso' ? Math.max(0, (this.ahora() - this.inicioVuelta()) / 1000) : 0,
  );

  /** Tu vuelta más rápida, o null si aún no has terminado ninguna */
  readonly mejorVuelta = computed<VueltaGps | null>(() =>
    this.vueltas().reduce<VueltaGps | null>(
      (mejor, vuelta) => (mejor === null || vuelta.segundos < mejor.segundos ? vuelta : mejor),
      null,
    ),
  );

  /** La última vuelta terminada, o null */
  readonly ultimaVuelta = computed(() => this.vueltas().at(-1) ?? null);

  /** Segundos desde la salida hasta la última vuelta cerrada */
  readonly segundosTotales = computed(() =>
    this.vueltas().reduce((total, vuelta) => total + vuelta.segundos, 0),
  );

  constructor() {
    // Cada lectura válida del GPS puede cerrar una vuelta (si el modo está en marcha)
    this.gps.lecturasValidas.pipe(takeUntilDestroyed()).subscribe((p) => this.registrar(p));
    inject(DestroyRef).onDestroy(() => this.pararRefresco());
  }

  /**
   * Empieza en la posición actual, que pasa a ser la línea de salida y meta.
   * Devuelve false si todavía no hay una posición GPS fiable.
   */
  empezar(hora = Date.now()): boolean {
    const salida = this.gps.posicionValida();
    if (!salida || this.estado() === 'en-curso') {
      return false;
    }
    this.modo = new ModoVueltaRapida({ latitud: salida.latitud, longitud: salida.longitud });
    this.inicio = hora;
    this.ultimaPosicion = salida;
    this.inicioVuelta.set(hora);
    this.ahora.set(hora);
    this.vueltas.set([]);
    this.estado.set('en-curso');
    this.gps.iniciar();
    void this.pantalla.activar();
    this.refresco = setInterval(() => this.ahora.set(Date.now()), 200);
    return true;
  }

  /** Pasa una lectura del GPS a la detección de vueltas (PS-78) */
  registrar(posicion: PosicionGps, hora = Date.now()): void {
    if (this.estado() !== 'en-curso' || !this.modo) {
      return;
    }
    this.ultimaPosicion = posicion;
    const vuelta = this.modo.registrar({
      latitud: posicion.latitud,
      longitud: posicion.longitud,
      tiempoSegundos: this.segundosSesion(hora),
    });
    if (vuelta) {
      this.anotar(vuelta);
    }
  }

  /**
   * Cierra la vuelta a mano ahora mismo (botón "Vuelta"), como el botón "lap" de los relojes
   * deportivos. Sirve en una pista cubierta o si el GPS no da señal. Devuelve false si no había
   * nada que cerrar.
   */
  marcarVuelta(hora = Date.now()): boolean {
    if (this.estado() !== 'en-curso' || !this.modo || !this.ultimaPosicion) {
      return false;
    }
    // La vuelta se cierra en este momento, en el último sitio en el que te vio el GPS
    const posicion = this.ultimaPosicion;
    const sola = this.modo.registrar({
      latitud: posicion.latitud,
      longitud: posicion.longitud,
      tiempoSegundos: this.segundosSesion(hora),
    });
    const vuelta = sola ?? this.modo.marcarVuelta();
    if (!vuelta) {
      return false;
    }
    this.anotar(vuelta);
    return true;
  }

  /** Para el modo; las vueltas terminadas se quedan para verlas */
  terminar(): void {
    if (this.estado() !== 'en-curso') {
      return;
    }
    this.pararRefresco();
    this.gps.detener();
    void this.pantalla.desactivar();
    this.estado.set('terminado');
  }

  /** Lo deja todo como al principio */
  reiniciar(): void {
    this.pararRefresco();
    if (this.estado() === 'en-curso') {
      this.gps.detener();
      void this.pantalla.desactivar();
    }
    this.vueltas.set([]);
    this.modo = null;
    this.ultimaPosicion = null;
    this.estado.set('parado');
  }

  /** Apunta una vuelta recién cerrada, lanza su destello y la dice por voz */
  private anotar(vuelta: Vuelta): void {
    this.vueltas.update((vueltas) => [
      ...vueltas,
      {
        numero: vuelta.numero,
        segundos: vuelta.tiempoSegundos,
        resultado: vuelta.resultado,
        diferencia: vuelta.diferenciaConAnteriorSegundos,
      },
    ]);
    // La vuelta siguiente empieza justo en el momento del cruce de la línea
    this.inicioVuelta.set(this.inicio + vuelta.finSegundos * 1000);
    if (vuelta.resultado) {
      this.avisos.avisar(vuelta.resultado);
    }
    this.voz.decir(fraseVuelta(vuelta));
  }

  private segundosSesion(hora: number): number {
    return Math.max(0, (hora - this.inicio) / 1000);
  }

  private pararRefresco(): void {
    if (this.refresco !== null) {
      clearInterval(this.refresco);
      this.refresco = null;
    }
  }
}

/** Tiempo de una vuelta como se dice: "58,3 segundos" o "1 minuto y 32,4 segundos" */
export function tiempoParaDecir(segundos: number): string {
  const minutos = Math.floor(segundos / 60);
  const resto = segundos - minutos * 60;
  if (minutos === 0) {
    return cuantosSegundos(resto);
  }
  const textoMinutos = `${minutos} ${minutos === 1 ? 'minuto' : 'minutos'}`;
  return segundosParaDecir(resto) === '0'
    ? textoMinutos
    : `${textoMinutos} y ${cuantosSegundos(resto)}`;
}

/** Lo que dice la voz al cerrar una vuelta: "Vuelta 3: 1 minuto y 32,4 segundos. Tu vuelta más rápida" */
export function fraseVuelta(vuelta: Vuelta): string {
  const tiempo = `Vuelta ${vuelta.numero}: ${tiempoParaDecir(vuelta.tiempoSegundos)}.`;
  const diferencia = vuelta.diferenciaConAnteriorSegundos;
  if (vuelta.resultado === 'morado') {
    return `${tiempo} Tu vuelta más rápida`;
  }
  if (diferencia === null) {
    return tiempo;
  }
  return vuelta.resultado === 'mejor'
    ? `${tiempo} ${cuantosSegundos(diferencia)} mejor que la anterior`
    : `${tiempo} ${cuantosSegundos(diferencia)} peor que la anterior`;
}
