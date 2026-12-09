import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  Muestra,
  juzgarRitmo,
  metrosTotales,
  ritmoReciente,
  tramoEn,
  MARGEN_RITMO_S,
} from '../../../compartido/utilidades/entreno';
import { formatearDuracion, formatearRitmo } from '../../../compartido/utilidades/rutas';
import { EstadoRitmo, ResultadoTramo } from '../../../core/modelos/entrenamiento';
import { PosicionGps } from '../../../core/modelos/punto-gps';
import { haversineMetros } from '../../../core/servicios/calculo';
import { Cronometro } from '../../../core/servicios/cronometro';
import { Entrenamientos } from '../../../core/servicios/entrenamientos';
import { Gps } from '../../../core/servicios/gps';
import { PantallaEncendida } from '../../../core/servicios/pantalla-encendida';
import { Voz } from '../../../core/servicios/voz';

/** Fases del entrenamiento en el reloj */
type Fase = 'parado' | 'en-curso' | 'terminado';

/** Segundos mínimos entre dos avisos de voz de "acelera" / "frena", para no agobiar */
export const PAUSA_AVISOS_S = 30;

/** Texto y emoji de cada estado del ritmo (el emoji repite el mensaje: no depende del color) */
const ESTADOS: Record<EstadoRitmo, { emoji: string; texto: string }> = {
  bien: { emoji: '✅', texto: 'En ritmo' },
  lento: { emoji: '⏫', texto: 'Acelera' },
  rapido: { emoji: '⏬', texto: 'Frena un poco' },
  'sin-datos': { emoji: '📡', texto: 'Calculando ritmo…' },
};

/**
 * Entrenamiento guiado en el reloj (PS-102, /reloj/entreno?id=…).
 *
 * Sigue los tramos del entrenamiento con el GPS: enseña en qué tramo vas, cuánto le queda, tu
 * ritmo de los últimos 200 m frente al objetivo y si tienes que acelerar o frenar. Lo dice por
 * voz al empezar cada tramo y cuando te sales del ritmo. Termina solo al completar el último
 * tramo y enseña cómo te ha ido en cada uno.
 */
@Component({
  imports: [RouterLink],
  // Cronómetro propio: no se mezcla con el de una carrera contra la sombra
  providers: [Cronometro],
  selector: 'app-entreno-reloj',
  styleUrl: './entreno-reloj.css',
  templateUrl: './entreno-reloj.html',
})
export class EntrenoReloj implements OnInit, OnDestroy {
  private readonly gps = inject(Gps);
  private readonly cronometro = inject(Cronometro);
  private readonly pantalla = inject(PantallaEncendida);
  protected readonly voz = inject(Voz);
  protected readonly entreno = inject(Entrenamientos).obtener(
    inject(ActivatedRoute).snapshot.queryParamMap.get('id'),
  );

  protected readonly fase = signal<Fase>('parado');
  private readonly muestras = signal<Muestra[]>([]);
  private ultimaPosicion: PosicionGps | null = null;
  protected readonly resultados = signal<ResultadoTramo[]>([]);
  private inicioTramo: Muestra = { metros: 0, segundos: 0 };
  private ultimoAviso = -Infinity;
  /** Último "acelera"/"frena" anunciado; vuelve a 'bien' al recuperar el ritmo */
  private ultimoAvisado: EstadoRitmo = 'sin-datos';
  /** Texto que se anuncia a los lectores de pantalla (lo mismo que dice la voz) */
  protected readonly anuncio = signal('');

  private readonly tramos = this.entreno?.tramos ?? [];
  protected readonly totalMetros = metrosTotales(this.tramos);
  protected readonly metros = computed(() => this.muestras().at(-1)?.metros ?? 0);
  protected readonly posicion = computed(() => tramoEn(this.tramos, this.metros()));
  protected readonly tramo = computed(() => this.tramos[this.posicion().indice]);
  protected readonly ritmo = computed(() => ritmoReciente(this.muestras()));
  protected readonly estado = computed(() =>
    juzgarRitmo(this.tramo()?.ritmoSegundosKm ?? 0, this.ritmo()),
  );
  protected readonly textoEstado = computed(() => ESTADOS[this.estado()]);
  protected readonly textoRitmo = computed(() => formatearRitmo(this.ritmo()).replace(' /km', ''));
  protected readonly textoObjetivo = computed(() =>
    formatearRitmo(this.tramo()?.ritmoSegundosKm ?? null),
  );
  protected readonly tiempo = computed(() => formatearDuracion(this.cronometro.segundos()));
  protected readonly restantes = computed(() => formatearMetros(this.posicion().restantes));
  /** Avance del tramo actual, de 0 a 100 */
  protected readonly avanceTramo = computed(() => {
    const total = this.tramo()?.metros ?? 1;
    return Math.min(100, Math.round((this.posicion().metrosEnTramo / total) * 100));
  });
  protected readonly avanceTotal = computed(() =>
    Math.min(100, Math.round((this.metros() / (this.totalMetros || 1)) * 100)),
  );

  protected readonly senal = computed(() => this.gps.posicionValida() !== null);
  protected readonly avisoEsError = computed(() => this.gps.error() !== null);
  protected readonly avisoInicio = computed(() =>
    this.gps.error()
      ? 'Activa el permiso de ubicación'
      : this.senal()
        ? 'Señal GPS lista'
        : 'Buscando señal GPS…',
  );

  protected readonly cumplidos = computed(() => this.resultados().filter((r) => r.cumplido).length);
  protected readonly filasResultado = computed(() =>
    this.resultados().map((r, i) => ({
      numero: i + 1,
      nombre: r.nombre,
      ritmo: formatearRitmo(r.ritmoSegundosKm),
      objetivo: formatearRitmo(r.objetivoSegundosKm),
      cumplido: r.cumplido,
    })),
  );
  protected readonly margen = MARGEN_RITMO_S;

  constructor() {
    this.gps.lecturasValidas.pipe(takeUntilDestroyed()).subscribe((p) => this.registrar(p));
  }

  ngOnInit(): void {
    if (this.entreno) this.gps.iniciar();
  }

  ngOnDestroy(): void {
    this.gps.detener();
    this.cronometro.reiniciar();
    void this.pantalla.desactivar();
  }

  protected empezar(): void {
    if (!this.entreno || !this.senal()) return;
    this.muestras.set([{ metros: 0, segundos: 0 }]);
    this.resultados.set([]);
    this.inicioTramo = { metros: 0, segundos: 0 };
    this.ultimaPosicion = this.gps.posicionValida();
    this.ultimoAviso = -Infinity;
    this.ultimoAvisado = 'sin-datos';
    this.cronometro.reiniciar();
    this.cronometro.iniciar();
    this.fase.set('en-curso');
    void this.pantalla.activar();
    this.avisar(`¡Vamos! ${this.presentarTramo(0)}`);
  }

  /** Termina antes de tiempo: cuenta el tramo a medias si llevas algo hecho */
  protected terminar(): void {
    if (this.fase() !== 'en-curso') return;
    const actual = this.muestras().at(-1)!;
    if (actual.metros - this.inicioTramo.metros >= 50) {
      this.cerrarTramo(this.posicion().indice, actual);
    }
    this.acabar();
  }

  protected otraVez(): void {
    this.fase.set('parado');
    this.cronometro.reiniciar();
  }

  /** Cada lectura buena del GPS suma metros, revisa el tramo y avisa si te sales del ritmo */
  private registrar(p: PosicionGps): void {
    if (this.fase() !== 'en-curso') return;
    const anterior = this.ultimaPosicion;
    this.ultimaPosicion = p;
    if (!anterior) return;
    const antes = this.muestras().at(-1)!;
    const muestra = {
      metros: antes.metros + haversineMetros(anterior, p),
      segundos: this.cronometro.milisegundos() / 1000,
    };
    const tramoAntes = this.posicion().indice;
    this.muestras.update((lista) => [...lista, muestra]);

    const ahora = this.posicion();
    if (ahora.terminado) {
      // Último tramo completado: el entrenamiento termina solo
      this.cerrarTramo(tramoAntes, muestra);
      this.acabar();
      return;
    }
    if (ahora.indice !== tramoAntes) {
      // Lo que te pasas del final del tramo cuenta para el que cierras (son pocos metros con el GPS)
      this.cerrarTramo(tramoAntes, muestra);
      this.avisar(this.presentarTramo(ahora.indice));
      this.ultimoAvisado = 'sin-datos';
      return;
    }
    this.avisarRitmo(muestra.segundos);
  }

  /**
   * "acelera" o "frena" cuando te sales del ritmo, una vez por cada vez que te sales y como mucho
   * cada PAUSA_AVISOS_S segundos (si te sales justo después de otro aviso, se dice al pasar la pausa)
   */
  private avisarRitmo(segundos: number): void {
    const estado = this.estado();
    if (estado === 'bien') this.ultimoAvisado = 'bien';
    if (estado !== 'lento' && estado !== 'rapido') return;
    if (estado === this.ultimoAvisado || segundos - this.ultimoAviso < PAUSA_AVISOS_S) return;
    this.ultimoAvisado = estado;
    this.avisar(
      estado === 'lento'
        ? `Acelera, objetivo ${this.textoObjetivo()}`
        : 'Vas muy rápido, frena un poco',
    );
  }

  private cerrarTramo(indice: number, fin: Muestra): void {
    const tramo = this.tramos[indice];
    const metros = fin.metros - this.inicioTramo.metros;
    const segundos = fin.segundos - this.inicioTramo.segundos;
    const ritmo = metros > 0 ? (segundos / metros) * 1000 : 0;
    this.resultados.update((lista) => [
      ...lista,
      {
        nombre: tramo.nombre,
        metros,
        objetivoSegundosKm: tramo.ritmoSegundosKm,
        segundos,
        ritmoSegundosKm: ritmo,
        cumplido: Math.abs(ritmo - tramo.ritmoSegundosKm) <= MARGEN_RITMO_S,
      },
    ]);
    this.inicioTramo = fin;
  }

  private acabar(): void {
    this.cronometro.pausar();
    this.fase.set('terminado');
    this.gps.detener();
    void this.pantalla.desactivar();
    this.avisar(
      `¡Entrenamiento terminado! Has cumplido ${this.cumplidos()} de ${this.resultados().length} tramos.`,
    );
  }

  private presentarTramo(indice: number): string {
    const tramo = this.tramos[indice];
    return `Tramo ${indice + 1}: ${tramo.nombre}. ${formatearMetros(tramo.metros)} a ${formatearRitmo(tramo.ritmoSegundosKm)}`;
  }

  private avisar(texto: string): void {
    this.ultimoAviso = this.cronometro.milisegundos() / 1000;
    this.anuncio.set(texto);
    this.voz.decir(texto.replace('/km', 'el kilómetro'));
  }
}

/** "1,2 km" o "350 m" */
function formatearMetros(metros: number): string {
  return metros >= 1000
    ? `${(metros / 1000).toFixed(1).replace('.', ',')} km`
    : `${Math.max(0, Math.round(metros))} m`;
}
