import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  ChartConfiguration,
  LineController,
  LineElement,
  Legend,
  LinearScale,
  PointElement,
  Tooltip,
} from 'chart.js';

// Solo se registran las piezas de Chart.js que se usan (barras, líneas, tooltip y leyenda):
// así el paquete que descarga el navegador es mucho más pequeño que con Chart.js completo.
Chart.register(
  BarController,
  BarElement,
  LineController,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
);

/** Tipos de gráfico que se pueden pintar */
export type TipoGrafico = 'bar' | 'line';

/** Colores de la app que necesita el gráfico (Chart.js dibuja en un canvas y no lee CSS) */
export interface ColoresGrafico {
  serie: string;
  /** Color de la segunda serie (por ejemplo, la sombra) */
  serieExtra: string;
  texto: string;
  rejilla: string;
}

/** Segunda serie opcional, para comparar (PS-88): tus tiempos frente a los de la sombra */
export interface SerieExtra {
  nombre: string;
  valores: number[];
}

/** Datos para montar la configuración de Chart.js */
export interface DatosGrafico {
  tipo: TipoGrafico;
  etiquetas: string[];
  valores: number[];
  nombreSerie: string;
  /** Cómo se escribe un valor en el eje y en el tooltip (por ejemplo "5:17 /km") */
  formato: (valor: number) => string;
  colores: ColoresGrafico;
  /** false si el usuario ha pedido reducir el movimiento */
  animar: boolean;
  /** Segunda serie para comparar; con ella se enseña la leyenda (PS-88) */
  serieExtra?: SerieExtra | null;
  /** Barras horizontales: mejor cuando las etiquetas son nombres largos (PS-88) */
  horizontal?: boolean;
}

/**
 * Monta la configuración de Chart.js a partir de los datos. Es una función aparte para
 * poder probarla sin canvas (en las pruebas no hay navegador de verdad para dibujar).
 */
export function crearConfiguracion(datos: DatosGrafico): ChartConfiguration {
  const { colores } = datos;
  const horizontal = datos.horizontal === true;
  const serie = (nombre: string, valores: number[], color: string) => ({
    label: nombre,
    data: valores,
    backgroundColor: color,
    borderColor: color,
    borderWidth: 2,
    borderRadius: datos.tipo === 'bar' ? 6 : 0,
    pointRadius: 4,
    tension: 0.25,
  });
  const datasets = [serie(datos.nombreSerie, datos.valores, colores.serie)];
  if (datos.serieExtra) {
    datasets.push(serie(datos.serieExtra.nombre, datos.serieExtra.valores, colores.serieExtra));
  }
  // El eje de las categorías (etiquetas) y el de los valores se cambian en las barras horizontales
  const ejeCategorias = { ticks: { color: colores.texto }, grid: { display: false } };
  const ejeValores = {
    beginAtZero: datos.tipo === 'bar',
    ticks: {
      color: colores.texto,
      callback: (valor: string | number) => datos.formato(Number(valor)),
    },
    grid: { color: colores.rejilla },
  };
  return {
    type: datos.tipo,
    data: { labels: datos.etiquetas, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: horizontal ? 'y' : 'x',
      animation: datos.animar ? undefined : false,
      plugins: {
        // Con dos series hace falta saber cuál es cuál
        legend: { display: Boolean(datos.serieExtra), labels: { color: colores.texto } },
        tooltip: {
          callbacks: {
            label: (contexto) => {
              const valor = horizontal ? contexto.parsed.x : contexto.parsed.y;
              return `${contexto.dataset.label}: ${datos.formato(valor ?? 0)}`;
            },
          },
        },
      },
      scales: horizontal
        ? { x: ejeValores, y: ejeCategorias }
        : { x: ejeCategorias, y: ejeValores },
    },
  };
}

/** true si el usuario ha pedido reducir el movimiento (o si el navegador no sabe decirlo) */
function reducirMovimiento(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Lee un color de las variables CSS de styles.css (con un valor por si no existe) */
function colorCss(nombre: string, porDefecto: string): string {
  const valor = getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
  return valor || porDefecto;
}

/**
 * Gráfico de barras o de línea con Chart.js (PS-76).
 *
 * Un canvas no lo lee un lector de pantalla, así que el gráfico lleva `role="img"` y una
 * descripción con los datos (`descripcion`). Quien lo use debe dar además los datos en texto.
 */
@Component({
  selector: 'app-grafico',
  template: `<canvas #lienzo role="img" [attr.aria-label]="descripcion()"></canvas>`,
  styles: `
    :host {
      position: relative;
      display: block;
      height: 220px;
    }
  `,
})
export class Grafico {
  readonly tipo = input<TipoGrafico>('bar');
  readonly etiquetas = input.required<string[]>();
  readonly valores = input.required<number[]>();
  readonly nombreSerie = input.required<string>();
  readonly formato = input<(valor: number) => string>((valor) => String(valor));
  /** Segunda serie para comparar (opcional, PS-88) */
  readonly serieExtra = input<SerieExtra | null>(null);
  /** Barras horizontales (PS-88) */
  readonly horizontal = input(false);
  /** Resumen en texto del gráfico para los lectores de pantalla */
  readonly descripcion = input.required<string>();

  private readonly lienzo = viewChild.required<ElementRef<HTMLCanvasElement>>('lienzo');
  /** true cuando el canvas ya está en la página y se puede dibujar */
  private readonly enPagina = signal(false);
  private grafico: Chart | null = null;

  constructor() {
    afterNextRender(() => this.enPagina.set(true));

    // Cada vez que cambian los datos se vuelve a dibujar
    effect(() => {
      if (!this.enPagina()) {
        return;
      }
      this.dibujar(
        crearConfiguracion({
          tipo: this.tipo(),
          etiquetas: this.etiquetas(),
          valores: this.valores(),
          nombreSerie: this.nombreSerie(),
          formato: this.formato(),
          serieExtra: this.serieExtra(),
          horizontal: this.horizontal(),
          colores: {
            serie: colorCss('--color-primario', '#957aff'),
            serieExtra: colorCss('--color-texto-suave', '#8b949e'),
            texto: colorCss('--color-texto-suave', '#8b949e'),
            rejilla: colorCss('--color-borde', '#30363d'),
          },
          animar: !reducirMovimiento(),
        }),
      );
    });

    inject(DestroyRef).onDestroy(() => this.grafico?.destroy());
  }

  private dibujar(configuracion: ChartConfiguration): void {
    const contexto = this.lienzo().nativeElement.getContext('2d');
    if (!contexto) {
      return;
    }
    this.grafico?.destroy();
    this.grafico = new Chart(contexto, configuracion);
  }
}
