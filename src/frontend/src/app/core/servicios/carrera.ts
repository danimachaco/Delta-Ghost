import { Service, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  distanciaSombraEn,
  distanciasAcumuladas,
  tiempoSombraEn,
} from '../../compartido/utilidades/sombra';
import { PosicionGps } from '../modelos/punto-gps';
import { PuntoGps, Ruta } from '../modelos/ruta';
import { ResultadoAviso } from '../modelos/aviso';
import { ResultadoSector, Sombra } from '../modelos/sombra';
import { AvisoSector } from './aviso-sector';
import { Calculo } from './calculo';
import { Cronometro } from './cronometro';
import { Gps } from './gps';
import { PantallaEncendida } from './pantalla-encendida';
import { ComparacionSectores, Sectores } from './sectores';
import { Voz, cuantosSegundos } from './voz';

/**
 * Segundos sin lecturas del GPS a partir de los cuales se da por hecho que estás parado (o sin
 * señal) y la diferencia con la sombra vuelve a crecer con el reloj (PS-90). El GPS da una
 * lectura por segundo, así que mientras corres nunca se llega a este margen.
 */
export const MARGEN_SIN_LECTURAS_S = 2;

/**
 * Metros que pueden faltar para dar la meta por alcanzada. El GPS casi nunca da una lectura
 * justo en la línea de meta, y sumar muchos tramos cortos deja siempre unos milímetros por debajo
 * de la longitud de la ruta; sin este margen la carrera no terminaría sola (PS-62).
 */
export const MARGEN_META_M = 10;

/** Fases de la carrera: sin empezar, corriendo contra la sombra o ya terminada */
export type EstadoCarrera = 'sin-carrera' | 'en-curso' | 'terminada';

/**
 * Carrera contra la sombra (PS-42).
 *
 * - Guarda qué ruta se corre y su sombra, y pone en marcha el cronómetro y el GPS (PS-44).
 * - Calcula en vivo dónde vas tú, dónde va tu sombra y la diferencia de tiempo (PS-45):
 *   tu distancia sale de tus puntos GPS filtrados (PS-32) y el servicio Calculo (PS-31);
 *   la de la sombra, de sus puntos y el tiempo del cronómetro (PS-38).
 * - Mantiene la pantalla encendida mientras se corre (PS-46).
 * - Al terminar cada sector lo compara con la sombra (PS-48) y lanza el destello verde o rojo
 *   del reloj (PS-49). Hasta la PS-90 esto solo pasaba en la demo, no en una carrera de verdad.
 * - Si el sector es más rápido que el mejor de TODOS los corredores de la ruta (PS-67), el
 *   destello es morado, como el sector morado de la F1 (PS-68).
 * - Dice por voz cómo ha ido cada sector y el resultado al llegar a la meta (servicio Voz).
 *
 * Es un servicio de toda la app porque la carrera se empieza en la pantalla
 * "Elige ruta" y sigue viva en la pantalla del reloj, que solo lee sus datos.
 */
@Service()
export class Carrera {
  private readonly cronometro = inject(Cronometro);
  private readonly gps = inject(Gps);
  private readonly calculo = inject(Calculo);
  private readonly pantalla = inject(PantallaEncendida);
  private readonly sectores = inject(Sectores);
  private readonly avisos = inject(AvisoSector);
  private readonly voz = inject(Voz);

  /**
   * Mejor tiempo de cada sector entre todos los corredores (número de sector → segundos), de
   * GET /api/rutas/{id}/sectores/mejores (PS-67). Vacío si no se han podido descargar.
   */
  private mejoresSectores = new Map<number, number>();

  /** Comparación por sectores de la carrera en curso (null si no se empezó con iniciar()) */
  private comparacion: ComparacionSectores | null = null;

  /**
   * Segundos de carrera (con decimales) de tu última lectura del GPS. La diferencia con la
   * sombra se calcula en ese momento, que es cuando se sabe dónde estabas (PS-90).
   */
  private readonly tiempoUltimaLectura = signal(0);

  readonly estado = signal<EstadoCarrera>('sin-carrera');
  /** Ruta que se está corriendo */
  readonly ruta = signal<Ruta | null>(null);
  /** Mejor marca de esa ruta, contra la que se corre */
  readonly sombra = signal<Sombra | null>(null);
  /** Tiempo de carrera en segundos (lo lleva el cronómetro de la PS-38) */
  readonly segundos = this.cronometro.segundos;
  /** Tus puntos GPS en esta carrera, con los segundos en los que pasaste por cada uno */
  readonly puntos = signal<PuntoGps[]>([]);
  /** Sectores que ya has terminado, con tu tiempo y el de la sombra (para el resumen, PS-50) */
  readonly sectoresTerminados = signal<readonly ResultadoSector[]>([]);

  /** Metros desde la salida hasta cada punto de la sombra (se calcula una vez por carrera) */
  private readonly acumuladasSombra = computed(() =>
    distanciasAcumuladas(this.sombra()?.puntos ?? []),
  );

  /** Longitud de la ruta en metros: lo que recorrió la sombra de la salida a la meta */
  readonly distanciaRutaMetros = computed(() => this.acumuladasSombra().at(-1) ?? 0);

  /** Metros que llevas tú, sin pasar de la longitud de la ruta */
  readonly distanciaMetros = computed(() =>
    Math.min(this.calculo.distanciaTotal(this.puntos()), this.distanciaRutaMetros()),
  );

  /**
   * true si has llegado a la meta (con un margen de MARGEN_META_M metros, y nunca más de un
   * 10 % de la ruta). Solo entonces termina sola y se puede guardar (PS-62).
   */
  readonly completada = computed(() => {
    const meta = this.distanciaRutaMetros();
    return meta > 0 && this.distanciaMetros() >= meta - Math.min(MARGEN_META_M, meta / 10);
  });

  /** Tu progreso en la ruta: 0 = salida, 1 = meta */
  readonly progresoTu = computed(() => this.fraccion(this.distanciaMetros()));

  /** Progreso de la sombra en el mismo tiempo de carrera que llevas tú */
  readonly progresoSombra = computed(() => {
    const sombra = this.sombra();
    if (!sombra) return 0;
    const metros = distanciaSombraEn(sombra.puntos, this.acumuladasSombra(), this.tiempoActual());
    return this.fraccion(metros);
  });

  /**
   * Diferencia con la sombra en segundos: lo que tardaste tú en llegar a donde te vio el GPS
   * por última vez menos lo que tardó la sombra en llegar a ese mismo sitio.
   * Negativo = vas por delante (mejor); positivo = vas por detrás. Es null si no hay carrera.
   *
   * PS-90: antes se restaba el tiempo de AHORA, que avanza cada milisegundo, mientras que tu
   * distancia solo cambia con cada lectura del GPS (una por segundo). La diferencia subía en
   * diente de sierra hasta 1 s y bajaba de golpe en cada lectura, y el reloj saltaba de verde a
   * rojo sin parar cuando ibas cerca de la sombra. Si pasan más de MARGEN_SIN_LECTURAS_S sin
   * lecturas (estás parado o sin señal), la diferencia vuelve a crecer con el reloj.
   */
  readonly diferencia = computed<number | null>(() => {
    const sombra = this.sombra();
    if (!sombra || this.estado() === 'sin-carrera') return null;
    const tiempoSombra = tiempoSombraEn(
      sombra.puntos,
      this.acumuladasSombra(),
      this.distanciaMetros(),
    );
    const ultima = this.tiempoUltimaLectura();
    const sinLecturas = Math.max(0, this.tiempoActual() - ultima - MARGEN_SIN_LECTURAS_S);
    return ultima + sinLecturas - tiempoSombra;
  });

  /** Última posición añadida, para no añadir la misma dos veces */
  private ultimaPosicion: PosicionGps | null = null;

  constructor() {
    // Cada lectura válida del GPS se añade a tu recorrido (registrar() la ignora si no hay carrera).
    // Se usa la suscripción y no la signal posicionValida para no perder lecturas que lleguen juntas.
    this.gps.lecturasValidas.pipe(takeUntilDestroyed()).subscribe((p) => this.registrar(p));
  }

  /**
   * Empieza a correr la ruta contra su sombra: el cronómetro arranca desde cero y el GPS
   * se queda encendido. Devuelve false si ya hay una carrera en curso o si la sombra
   * no tiene puntos suficientes para compararse con ella.
   */
  iniciar(ruta: Ruta, sombra: Sombra, mejores: MejoresTiemposSector = []): boolean {
    if (this.estado() === 'en-curso' || sombra.puntos.length < 2) {
      return false;
    }
    // Los mejores tiempos solo valen si los sectores son los mismos que los de la sombra
    this.mejoresSectores =
      sombra.sectores?.length && sombra.sectores.length === mejores.length
        ? new Map(mejores.map((m) => [m.numero, m.tiempoSegundos]))
        : new Map();
    this.ruta.set(ruta);
    this.sombra.set(sombra);
    // La salida es donde estás al pulsar Empezar (la pantalla espera a tener señal fiable)
    const salida = this.gps.posicionValida();
    this.ultimaPosicion = salida;
    this.puntos.set(salida ? [aPunto(salida, 0)] : []);
    this.tiempoUltimaLectura.set(0);
    this.sectoresTerminados.set([]);
    // Sectores: los que manda el backend con la sombra o, si no hay, la ruta dividida en 3
    this.comparacion = sombra.sectores?.length
      ? this.sectores.comparar(ruta.puntos, sombra.puntos, sombra.sectores)
      : this.sectores.comparar(ruta.puntos, sombra.puntos);
    this.gps.iniciar();
    this.cronometro.reiniciar();
    this.cronometro.iniciar();
    // Si la pantalla se apagara, el navegador frenaría la página y el reloj dejaría de verse
    void this.pantalla.activar();
    this.estado.set('en-curso');
    return true;
  }

  /** Añade una lectura del GPS a tu recorrido y termina la carrera al llegar a la meta */
  registrar(posicion: PosicionGps): void {
    if (this.estado() !== 'en-curso' || posicion === this.ultimaPosicion) {
      return;
    }
    this.ultimaPosicion = posicion;
    this.puntos.update((puntos) => {
      // El tiempo nunca puede ir hacia atrás (el backend rechazaría la carrera)
      const anterior = puntos.at(-1)?.tiempoSegundos ?? 0;
      return [...puntos, aPunto(posicion, Math.max(anterior, this.segundos()))];
    });
    this.tiempoUltimaLectura.set(this.tiempoActual());
    this.comprobarSectores();
    if (this.completada()) {
      this.terminar();
    }
  }

  /**
   * Lanza el destello verde o rojo por cada sector que se acaba de terminar (PS-48/49).
   * La demo (PS-81) prepara la carrera sin iniciar() y compara los sectores por su cuenta,
   * así que en ella `comparacion` es null y no se avisa dos veces.
   */
  private comprobarSectores(): void {
    if (!this.comparacion) return;
    // Si la meta se da por alcanzada con unos metros de margen, se cuenta la meta exacta
    const metros = this.completada() ? this.distanciaRutaMetros() : this.distanciaMetros();
    const terminados = this.comparacion.actualizar(metros, this.tiempoActual());
    for (const resultado of terminados) {
      const aviso = this.avisoDe(resultado);
      this.avisos.avisar(aviso);
      this.voz.decir(fraseSector(resultado, aviso));
    }
    if (terminados.length > 0) {
      this.sectoresTerminados.set([...this.comparacion.resultados]);
    }
  }

  /**
   * Verde si has ido más rápido que la sombra, rojo si no, y morado si además has batido el
   * mejor tiempo de ese sector de todos los corredores de la ruta (PS-67/68).
   */
  private avisoDe(resultado: ResultadoSector): ResultadoAviso {
    const mejor = this.mejoresSectores.get(resultado.numero);
    if (mejor !== undefined && resultado.tiempoCorredor < mejor) {
      return 'morado';
    }
    return resultado.color === 'verde' ? 'mejor' : 'peor';
  }

  /** Para el cronómetro y apaga el GPS; los datos se quedan para el resumen */
  terminar(): void {
    if (this.estado() !== 'en-curso') {
      return;
    }
    this.cronometro.pausar();
    this.gps.detener();
    void this.pantalla.desactivar();
    this.estado.set('terminada');
    // En la meta se dice el resultado final (si se para antes con Terminar, no)
    const diferencia = this.diferencia();
    if (this.completada() && diferencia !== null) {
      this.voz.decir(
        diferencia <= 0
          ? `Meta. Has ganado a tu sombra por ${cuantosSegundos(diferencia)}`
          : `Meta. Tu sombra ha llegado ${cuantosSegundos(diferencia)} antes`,
      );
    }
  }

  /** Olvida la carrera y lo deja todo como al principio */
  descartar(): void {
    this.cronometro.reiniciar();
    this.gps.detener();
    void this.pantalla.desactivar();
    this.ruta.set(null);
    this.sombra.set(null);
    this.puntos.set([]);
    this.ultimaPosicion = null;
    this.tiempoUltimaLectura.set(0);
    this.sectoresTerminados.set([]);
    this.comparacion = null;
    this.mejoresSectores = new Map();
    this.estado.set('sin-carrera');
  }

  /** Tiempo de carrera con décimas, para que el punto de la sombra avance suave */
  private tiempoActual(): number {
    return this.cronometro.milisegundos() / 1000;
  }

  /** Metros → fracción de la ruta (0–1) */
  private fraccion(metros: number): number {
    const total = this.distanciaRutaMetros();
    return total > 0 ? Math.min(1, metros / total) : 0;
  }
}

/** Convierte una lectura del GPS en un punto de la carrera (la precisión no se guarda) */
function aPunto(posicion: PosicionGps, tiempoSegundos: number): PuntoGps {
  const punto: PuntoGps = {
    latitud: posicion.latitud,
    longitud: posicion.longitud,
    tiempoSegundos,
  };
  // PS-98: con altitud se puede calcular el desnivel del resumen
  if (typeof posicion.altitud === 'number') {
    punto.altitud = posicion.altitud;
  }
  return punto;
}

/** Mejor tiempo de cada sector de la ruta, como lo manda el backend (PS-67) */
export type MejoresTiemposSector = readonly { numero: number; tiempoSegundos: number }[];

/** Lo que dice la voz al terminar un sector: "Sector 2. 3,2 segundos mejor que tu sombra" */
export function fraseSector(resultado: ResultadoSector, aviso: ResultadoAviso): string {
  const sector = `Sector ${resultado.numero}.`;
  if (aviso === 'morado') {
    return `${sector} Sector morado: el más rápido de la ruta`;
  }
  const segundos = cuantosSegundos(resultado.diferenciaSector);
  return aviso === 'mejor'
    ? `${sector} ${segundos} mejor que tu sombra`
    : `${sector} ${segundos} peor que tu sombra`;
}
