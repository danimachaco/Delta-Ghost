import { Component, OnDestroy, OnInit, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MapaVivo } from '../../../compartido/componentes/mapa-vivo/mapa-vivo';
import {
  RITMOS_DIBUJO,
  metrosDibujo,
  rutaDibujada,
} from '../../../compartido/utilidades/dibujar-ruta';
import { formatearDuracion, formatearRitmo } from '../../../compartido/utilidades/rutas';
import { ErrorApi } from '../../../core/modelos/error-api';
import { Coordenada } from '../../../core/servicios/calculo';
import { Gps } from '../../../core/servicios/gps';
import { Rutas } from '../../../core/servicios/rutas';

/** La ruta tiene que medir al menos esto para que tenga sectores con sentido */
export const METROS_MINIMOS_DIBUJO = 200;

/**
 * Dibujar una ruta en el mapa (PS-101, /app/dibujar).
 *
 * Tocas el mapa para marcar el recorrido, eliges el ritmo de tu primera sombra y la guardas con
 * POST /api/rutas, como si la hubieras grabado corriendo. Después la puedes correr en el reloj:
 * la carrera termina sola al llegar al final de la ruta.
 */
@Component({
  imports: [FormsModule, RouterLink, MapaVivo],
  selector: 'app-dibujar-ruta',
  styleUrl: './dibujar-ruta.css',
  templateUrl: './dibujar-ruta.html',
})
export class DibujarRuta implements OnInit, OnDestroy {
  private readonly rutas = inject(Rutas);
  private readonly router = inject(Router);
  private readonly gps = inject(Gps);

  /** Puntos que has tocado en el mapa */
  protected readonly marcas = signal<Coordenada[]>([]);
  protected readonly cerrar = signal(false);
  protected nombre = '';
  /** Ritmo de la sombra en s/km (por defecto 6:00 /km, un ritmo cómodo) */
  protected ritmo = signal(360);
  protected readonly ritmos = RITMOS_DIBUJO.map((s) => ({ valor: s, texto: formatearRitmo(s) }));

  protected readonly guardando = signal(false);
  protected readonly error = signal('');
  /** Donde estás, para centrar el mapa al abrirlo (solo una vez) */
  protected readonly centro = signal<Coordenada | null>(null);

  /** Línea que se ve en el mapa: tus marcas y, si cierras el circuito, la vuelta a la salida */
  protected readonly linea = computed(() => {
    const marcas = this.marcas();
    return this.cerrar() && marcas.length > 2 ? [...marcas, marcas[0]] : marcas;
  });
  protected readonly metros = computed(() => metrosDibujo(this.marcas(), this.cerrar()));
  protected readonly distancia = computed(
    () => `${(this.metros() / 1000).toFixed(2).replace('.', ',')} km`,
  );
  protected readonly tiempoEstimado = computed(() =>
    formatearDuracion(Math.round((this.metros() / 1000) * this.ritmo())),
  );

  /** Qué falta para poder guardar, o null si está todo */
  protected readonly falta = computed(() => {
    if (this.marcas().length < 2) return 'Toca el mapa al menos en dos sitios para marcar la ruta.';
    if (this.metros() < METROS_MINIMOS_DIBUJO)
      return `La ruta tiene que medir al menos ${METROS_MINIMOS_DIBUJO} m.`;
    return null;
  });

  constructor() {
    // En cuanto el GPS da tu posición, se centra el mapa ahí y se apaga para no gastar batería
    effect(() => {
      const posicion = this.gps.posicionValida();
      if (posicion && !this.centro()) {
        this.centro.set({ latitud: posicion.latitud, longitud: posicion.longitud });
        this.gps.detener();
      }
    });
  }

  ngOnInit(): void {
    this.gps.iniciar();
  }

  ngOnDestroy(): void {
    this.gps.detener();
  }

  protected marcar(punto: Coordenada): void {
    this.marcas.update((marcas) => [...marcas, punto]);
    this.error.set('');
  }

  protected deshacer(): void {
    this.marcas.update((marcas) => marcas.slice(0, -1));
  }

  protected borrar(): void {
    this.marcas.set([]);
  }

  /** Guarda la ruta. Con `correr` abre después "Elige sombra" en el reloj para salir ya */
  protected guardar(correr: boolean): void {
    const nombre = this.nombre.trim();
    if (this.falta()) return;
    if (!nombre) {
      this.error.set('Ponle un nombre a la ruta.');
      return;
    }
    this.guardando.set(true);
    this.error.set('');
    this.rutas
      .crear({ nombre, puntos: rutaDibujada(this.marcas(), this.ritmo(), this.cerrar()) })
      .subscribe({
        next: (ruta) => {
          this.guardando.set(false);
          void this.router.navigateByUrl(
            correr ? `/reloj/sombra?ruta=${encodeURIComponent(ruta.id)}` : '/app',
          );
        },
        error: (error: ErrorApi) => {
          this.guardando.set(false);
          this.error.set(error.mensaje);
        },
      });
  }
}
