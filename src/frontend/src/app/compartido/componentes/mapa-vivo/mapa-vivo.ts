import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import * as L from 'leaflet';
import { Coordenada } from '../../../core/servicios/calculo';

/** Zoom al que se ve bien una calle mientras corres */
const ZOOM_CALLE = 17;

/**
 * Mapa en vivo (PS-96, Leaflet + OpenStreetMap). Lo usan la pantalla GPS, la de grabar ruta y,
 * más adelante, la de dibujar rutas. Puede enseñar:
 *  - tu posición, con un corredor 🏃 y el círculo de precisión del GPS;
 *  - el recorrido que llevas (línea morada) con la bandera 🏁 en la salida;
 *  - una ruta de fondo para seguir (línea discontinua), por ejemplo una ruta dibujada;
 *  - y avisa de dónde tocas el mapa (`toque`), para dibujar rutas.
 * Mientras `seguir` sea true, el mapa se mueve solo para tenerte en el centro. Si lo arrastras deja
 * de seguirte, y el botón "Centrar" lo vuelve a activar.
 */
@Component({
  selector: 'app-mapa-vivo',
  template: `
    <div #lienzo class="lienzo" role="region" [attr.aria-label]="descripcion()"></div>
    @if (posicion() && !siguiendo()) {
      <button type="button" class="centrar" (click)="centrar()">
        <span aria-hidden="true">◎</span> Centrar
      </button>
    }
  `,
  styleUrl: './mapa-vivo.css',
})
export class MapaVivo {
  /** Tu posición actual (null mientras no hay señal) */
  readonly posicion = input<Coordenada | null>(null);
  /** Precisión del GPS en metros, para el círculo alrededor de tu posición */
  readonly precision = input<number | null>(null);
  /** Recorrido que llevas (o que has hecho) */
  readonly recorrido = input<readonly Coordenada[]>([]);
  /** Ruta de referencia en línea discontinua (por ejemplo, la ruta que vas a seguir) */
  readonly rutaFondo = input<readonly Coordenada[]>([]);
  /** true para que el mapa te siga mientras te mueves */
  readonly seguir = input(true);
  /** false para no reencuadrar el recorrido cada vez que cambia (al dibujar una ruta, PS-101) */
  readonly encuadrar = input(true);
  /** Punto en el que centrar el mapa la primera vez que llega (por ejemplo, donde estás al dibujar) */
  readonly centro = input<Coordenada | null>(null);
  /** Texto para lectores de pantalla (el mapa es visual) */
  readonly descripcion = input('Mapa con tu posición');

  /** Coordenada del punto del mapa que se ha tocado */
  readonly toque = output<Coordenada>();

  private readonly lienzo = viewChild.required<ElementRef<HTMLDivElement>>('lienzo');
  private readonly mapa = signal<L.Map | null>(null);
  /** true mientras el mapa sigue tu posición (se apaga si lo arrastras) */
  protected readonly siguiendo = signal(true);
  /** Última ruta de fondo encuadrada: se vuelve a encuadrar si cambia (PS-101) */
  private fondoAjustado: readonly Coordenada[] | null = null;
  private centrado = false;

  private readonly marcador = L.marker([0, 0], {
    icon: L.divIcon({
      className: 'marcador-corredor',
      html: '<span class="pulso"></span><span class="cara">🏃</span>',
      iconSize: [40, 40],
      iconAnchor: [20, 20],
    }),
    keyboard: false,
    interactive: false,
  });
  private readonly circulo = L.circle([0, 0], {
    radius: 1,
    color: '#957aff',
    weight: 1,
    fillColor: '#957aff',
    fillOpacity: 0.12,
    interactive: false,
  });
  private readonly linea = L.polyline([], { color: '#957aff', weight: 6, opacity: 0.95 });
  private readonly fondo = L.polyline([], {
    color: '#8b949e',
    weight: 5,
    opacity: 0.8,
    dashArray: '8 10',
  });
  private readonly salida = L.marker([0, 0], {
    icon: L.divIcon({
      className: 'marcador-salida',
      html: '🏁',
      iconSize: [28, 28],
      iconAnchor: [6, 26],
    }),
    keyboard: false,
    interactive: false,
  });

  constructor() {
    afterNextRender(() => {
      const mapa = L.map(this.lienzo().nativeElement, {
        zoomControl: true,
        attributionControl: true,
      }).setView([40.4168, -3.7038], 13);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '© OpenStreetMap',
      }).addTo(mapa);
      this.fondo.addTo(mapa);
      this.linea.addTo(mapa);
      // Si arrastras el mapa, deja de seguirte hasta que pulses "Centrar"
      mapa.on('dragstart', () => this.siguiendo.set(false));
      mapa.on('click', (e: L.LeafletMouseEvent) =>
        this.toque.emit({ latitud: e.latlng.lat, longitud: e.latlng.lng }),
      );
      this.mapa.set(mapa);
    });

    inject(DestroyRef).onDestroy(() => this.mapa()?.remove());

    effect(() => this.siguiendo.set(this.seguir()));

    // Posición y círculo de precisión
    effect(() => {
      const mapa = this.mapa();
      const posicion = this.posicion();
      if (!mapa) return;
      if (!posicion) {
        this.marcador.remove();
        this.circulo.remove();
        return;
      }
      const punto = L.latLng(posicion.latitud, posicion.longitud);
      this.marcador.setLatLng(punto).addTo(mapa);
      this.circulo
        .setLatLng(punto)
        .setRadius(Math.max(this.precision() ?? 0, 3))
        .addTo(mapa);
      if (this.siguiendo()) {
        mapa.setView(punto, Math.max(mapa.getZoom(), ZOOM_CALLE), { animate: true });
      }
    });

    // Recorrido y bandera de salida
    effect(() => {
      const mapa = this.mapa();
      const recorrido = this.recorrido();
      if (!mapa) return;
      this.linea.setLatLngs(recorrido.map((p) => [p.latitud, p.longitud]));
      if (recorrido.length > 0) {
        this.salida.setLatLng([recorrido[0].latitud, recorrido[0].longitud]).addTo(mapa);
      } else {
        this.salida.remove();
      }
      // Sin posición en vivo (por ejemplo, una ruta ya terminada) se encuadra el recorrido entero
      if (!this.posicion() && recorrido.length > 1 && this.encuadrar()) {
        mapa.fitBounds(this.linea.getBounds(), { padding: [24, 24] });
      }
    });

    // Ruta de fondo: se encuadra la primera vez que llega
    effect(() => {
      const mapa = this.mapa();
      const fondo = this.rutaFondo();
      if (!mapa) return;
      this.fondo.setLatLngs(fondo.map((p) => [p.latitud, p.longitud]));
      if (fondo.length > 1 && fondo !== this.fondoAjustado && !this.posicion()) {
        mapa.fitBounds(this.fondo.getBounds(), { padding: [24, 24] });
        this.fondoAjustado = fondo;
      }
    });

    // Centro inicial: solo la primera vez, para no quitarte el sitio si ya has movido el mapa
    effect(() => {
      const mapa = this.mapa();
      const centro = this.centro();
      if (!mapa || !centro || this.centrado) return;
      mapa.setView([centro.latitud, centro.longitud], 15);
      this.centrado = true;
    });
  }

  /** Vuelve a centrar el mapa en tu posición y a seguirte */
  protected centrar(): void {
    this.siguiendo.set(true);
    const posicion = this.posicion();
    const mapa = this.mapa();
    if (mapa && posicion) {
      mapa.setView([posicion.latitud, posicion.longitud], Math.max(mapa.getZoom(), ZOOM_CALLE));
    }
  }
}
