import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MapaVivo } from '../../../compartido/componentes/mapa-vivo/mapa-vivo';
import { Coordenada } from '../../../core/servicios/calculo';
import { MotivoDescarte } from '../../../core/servicios/filtro-gps';
import { ErrorGps, Gps } from '../../../core/servicios/gps';

/** Explicación de cada motivo por el que el filtro descarta una lectura (PS-32). */
const MOTIVOS: Record<MotivoDescarte, string> = {
  precision: 'precisión peor de 20 m',
  salto: 'salto imposible',
  repetida: 'lectura repetida',
};

/** Texto de ayuda para cada tipo de error del GPS. */
const MENSAJES: Record<ErrorGps, string> = {
  'permiso-denegado':
    'Has denegado el permiso de ubicación. Para activarlo, pulsa el candado junto a la dirección del navegador y permite "Ubicación"; en el móvil, revisa también Ajustes → Ubicación. Después recarga la página.',
  'no-disponible':
    'No se puede determinar tu posición. Comprueba que el GPS del dispositivo está activado y sal a un lugar con buena señal.',
  'tiempo-agotado': 'El GPS tarda demasiado en responder. Seguimos intentándolo…',
  'no-soportado': 'Este navegador no permite usar la ubicación.',
};

/** Convierte un número a texto con coma decimal, o "—" si aún no hay dato. */
function formatear(valor: number | undefined, decimales: number): string {
  return valor === undefined ? '—' : valor.toFixed(decimales).replace('.', ',');
}

/** Prototipo: muestra la posición GPS en vivo (HU-27). */
@Component({
  imports: [RouterLink, MapaVivo],
  selector: 'app-gps-pantalla',
  styleUrl: './gps-pantalla.css',
  templateUrl: './gps-pantalla.html',
})
export class GpsPantalla implements OnInit, OnDestroy {
  private readonly gps = inject(Gps);

  protected readonly posicion = this.gps.posicion;
  protected readonly error = this.gps.error;

  /** PS-96: las últimas posiciones válidas, para dibujar la estela en el mapa */
  protected readonly estela = signal<Coordenada[]>([]);

  /**
   * PS-96: calidad de la señal en 4 rayas, como la cobertura del móvil.
   * ≤ 5 m excelente, ≤ 10 m muy buena, ≤ 20 m buena (sirve para grabar), más: débil.
   */
  protected readonly senal = computed(() => {
    const p = this.posicion()?.precision;
    if (p === undefined) return { rayas: 0, emoji: '📡', texto: 'Buscando satélites…' };
    if (p <= 5) return { rayas: 4, emoji: '🟢', texto: 'Señal excelente' };
    if (p <= 10) return { rayas: 3, emoji: '🟢', texto: 'Señal muy buena' };
    if (p <= 20) return { rayas: 2, emoji: '🟡', texto: 'Señal buena' };
    return { rayas: 1, emoji: '🔴', texto: 'Señal débil: sal a un sitio despejado' };
  });
  protected readonly rayas = [1, 2, 3, 4];

  constructor() {
    this.gps.lecturasValidas
      .pipe(takeUntilDestroyed())
      .subscribe((p) =>
        this.estela.update((lista) =>
          [...lista, { latitud: p.latitud, longitud: p.longitud }].slice(-200),
        ),
      );
  }

  protected readonly latitud = computed(() => formatear(this.posicion()?.latitud, 6));
  protected readonly longitud = computed(() => formatear(this.posicion()?.longitud, 6));
  protected readonly precision = computed(() => {
    const p = this.posicion()?.precision;
    return p === undefined ? '—' : `${Math.round(p)} m`;
  });

  /** Precisión aceptable: 20 m o menos (el mismo umbral que usará la grabación) */
  protected readonly precisionBuena = computed(
    () => (this.posicion()?.precision ?? Infinity) <= 20,
  );

  /** Resumen del filtro: cuántas lecturas se han descartado y por qué la última */
  protected readonly descartadas = this.gps.descartadas;
  protected readonly motivoDescarte = computed(() => {
    const motivo = this.gps.ultimoDescarte();
    return motivo ? MOTIVOS[motivo] : null;
  });

  protected readonly mensajeError = computed(() => {
    const e = this.error();
    return e ? MENSAJES[e] : null;
  });

  ngOnInit(): void {
    this.gps.iniciar();
  }

  ngOnDestroy(): void {
    this.gps.detener();
  }
}
