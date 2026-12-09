import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import * as L from 'leaflet';
import { formatearDiferencia } from '../../../compartido/utilidades/formato-tiempo';
import { formatearDuracion, formatearRitmo } from '../../../compartido/utilidades/rutas';
import {
  ResultadoSector,
  crearSimulacion,
  resultadosSectores,
  situacion,
  tiempoEnMetros,
} from './simulacion';

/** Cada cuántos ms avanza la animación */
const TICK_MS = 50;

/** Colores de los sectores, los mismos que en el reloj */
const COLORES: Record<ResultadoSector | 'pendiente', string> = {
  pendiente: '#6e7681',
  mejor: '#2ecc71',
  peor: '#e74c3c',
  morado: '#d04dff',
};

const NOMBRES: Record<ResultadoSector, string> = {
  mejor: 'verde: más rápido que tu sombra',
  peor: 'rojo: tu sombra fue más rápida',
  morado: 'morado: el mejor tiempo de todos',
};

/**
 * Simulación interactiva de una carrera en la web pública (PS-103).
 *
 * Una vuelta al Retiro de Madrid sobre el mapa de verdad: tú (🏃) contra tu sombra (👻). Cada
 * sector se pinta de verde, rojo o morado al cerrarlo, como en el reloj, y al llegar a meta sale
 * el resumen de la carrera. Se puede pausar, repetir y cambiar la velocidad.
 */
@Component({
  selector: 'app-simulacion-carrera',
  styleUrl: './simulacion-carrera.css',
  templateUrl: './simulacion-carrera.html',
})
export class SimulacionCarrera {
  private readonly sim = crearSimulacion();
  private readonly sectores = resultadosSectores(this.sim);
  private readonly lienzo = viewChild.required<ElementRef<HTMLDivElement>>('lienzo');

  /** Segundos de carrera simulados */
  protected readonly t = signal(0);
  protected readonly corriendo = signal(false);
  protected readonly velocidad = signal(30);
  protected readonly velocidades = [10, 30, 60];

  private readonly finTu = this.sim.tu.at(-1)!;
  protected readonly terminada = computed(() => this.t() >= this.finTu);
  private readonly tu = computed(() => situacion(this.sim, this.sim.tu, this.t()));
  private readonly sombra = computed(() => situacion(this.sim, this.sim.sombra, this.t()));

  protected readonly tiempo = computed(() => formatearDuracion(Math.min(this.t(), this.finTu)));
  protected readonly km = computed(() => (this.tu().metros / 1000).toFixed(2).replace('.', ','));
  /** Diferencia con la sombra en el mismo punto de la ruta (negativo = vas por delante) */
  private readonly segundosDiferencia = computed(() => {
    const metros = this.tu().metros;
    if (metros <= 0) return 0;
    return (
      tiempoEnMetros(this.sim, this.sim.tu, metros) -
      tiempoEnMetros(this.sim, this.sim.sombra, metros)
    );
  });
  protected readonly diferencia = computed(() => formatearDiferencia(this.segundosDiferencia()));
  protected readonly vasDelante = computed(() => this.segundosDiferencia() <= 0);

  /** Sectores cerrados hasta ahora */
  protected readonly cerrados = computed(() =>
    this.sectores.filter((_, i) => this.sim.tu[this.sim.finSector[i]] <= this.t()),
  );
  protected readonly filasSectores = computed(() =>
    this.sectores.map((s, i) => {
      const cerrado = i < this.cerrados().length;
      return {
        numero: s.numero,
        resultado: cerrado ? s.resultado : null,
        texto: cerrado ? formatearDiferencia(s.diferencia) : '…',
        nombre: cerrado ? NOMBRES[s.resultado] : 'sin cerrar',
      };
    }),
  );
  /** Último sector cerrado, para el destello y el aviso a lectores de pantalla */
  protected readonly ultimo = computed(() => this.cerrados().at(-1) ?? null);
  protected readonly anuncio = computed(() => {
    const u = this.ultimo();
    if (this.terminada()) return `Carrera terminada en ${this.tiempo()}. ${this.textoFinal()}`;
    return u ? `Sector ${u.numero} en ${NOMBRES[u.resultado].split(':')[0]}` : '';
  });

  // Resumen final
  private readonly diferenciaFinal = this.finTu - this.sim.sombra.at(-1)!;
  protected readonly resumen = [
    { emoji: '⏱️', nombre: 'Tu tiempo', valor: formatearDuracion(this.finTu) },
    { emoji: '👻', nombre: 'Tu sombra', valor: formatearDuracion(this.sim.sombra.at(-1)!) },
    {
      emoji: '📏',
      nombre: 'Distancia',
      valor: `${(this.sim.totalMetros / 1000).toFixed(2).replace('.', ',')} km`,
    },
    {
      emoji: '💨',
      nombre: 'Ritmo medio',
      valor: formatearRitmo((this.finTu / this.sim.totalMetros) * 1000),
    },
    {
      emoji: '🏁',
      nombre: 'Sectores ganados',
      valor: `${this.sectores.filter((s) => s.resultado !== 'peor').length} de ${this.sectores.length}`,
    },
  ];
  protected readonly textoDiferenciaFinal = formatearDiferencia(this.diferenciaFinal);
  protected readonly textoFinal = () =>
    this.diferenciaFinal < 0
      ? '¡Has batido a tu sombra! Esta carrera será tu nueva sombra.'
      : 'Tu sombra ha ganado esta vez.';

  private mapa: L.Map | null = null;
  private readonly lineas: L.Polyline[] = [];
  private marcadorTu?: L.Marker;
  private marcadorSombra?: L.Marker;
  private intervalo?: ReturnType<typeof setInterval>;

  constructor() {
    afterNextRender(() => this.dibujarMapa());
    inject(DestroyRef).onDestroy(() => {
      this.parar();
      this.mapa?.remove();
    });
  }

  protected empezar(): void {
    if (this.terminada()) this.t.set(0);
    this.corriendo.set(true);
    clearInterval(this.intervalo);
    this.intervalo = setInterval(() => this.avanzar((TICK_MS / 1000) * this.velocidad()), TICK_MS);
  }

  protected pausar(): void {
    this.parar();
  }

  protected repetir(): void {
    this.t.set(0);
    this.pintar();
    this.empezar();
  }

  protected cambiarVelocidad(v: number): void {
    this.velocidad.set(v);
  }

  private avanzar(segundos: number): void {
    this.t.update((t) => Math.min(t + segundos, this.finTu));
    this.pintar();
    if (this.terminada()) this.parar();
  }

  private parar(): void {
    clearInterval(this.intervalo);
    this.intervalo = undefined;
    this.corriendo.set(false);
  }

  private dibujarMapa(): void {
    const mapa = L.map(this.lienzo().nativeElement, {
      zoomControl: false,
      scrollWheelZoom: false,
      attributionControl: true,
    });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap',
    }).addTo(mapa);
    // Un trozo de línea por sector, gris hasta que lo cierras
    this.sim.finSector.forEach((fin, i) => {
      const inicio = i === 0 ? 0 : this.sim.finSector[i - 1];
      const tramo = this.sim.puntos
        .slice(inicio, fin + 1)
        .map((p) => L.latLng(p.latitud, p.longitud));
      this.lineas.push(
        L.polyline(tramo, { color: COLORES.pendiente, weight: 6, opacity: 0.9 }).addTo(mapa),
      );
    });
    const icono = (cara: string, clase: string) =>
      L.divIcon({
        className: `corredor ${clase}`,
        html: cara,
        iconSize: [34, 34],
        iconAnchor: [17, 17],
      });
    const salida = this.sim.puntos[0];
    L.marker([salida.latitud, salida.longitud], {
      icon: L.divIcon({
        className: 'bandera',
        html: '🏁',
        iconSize: [26, 26],
        iconAnchor: [6, 24],
      }),
      keyboard: false,
      interactive: false,
    }).addTo(mapa);
    this.marcadorSombra = L.marker([salida.latitud, salida.longitud], {
      icon: icono('👻', 'sombra'),
      keyboard: false,
      interactive: false,
    }).addTo(mapa);
    this.marcadorTu = L.marker([salida.latitud, salida.longitud], {
      icon: icono('🏃', 'tu'),
      keyboard: false,
      interactive: false,
      zIndexOffset: 1000,
    }).addTo(mapa);
    mapa.fitBounds(L.latLngBounds(this.sim.puntos.map((p) => [p.latitud, p.longitud])), {
      padding: [20, 20],
    });
    this.mapa = mapa;
  }

  /** Mueve los dos corredores y colorea los sectores cerrados */
  private pintar(): void {
    const tu = this.tu().posicion;
    const sombra = this.sombra().posicion;
    this.marcadorTu?.setLatLng([tu.latitud, tu.longitud]);
    this.marcadorSombra?.setLatLng([sombra.latitud, sombra.longitud]);
    const cerrados = this.cerrados().length;
    this.lineas.forEach((linea, i) =>
      linea.setStyle({
        color: i < cerrados ? COLORES[this.sectores[i].resultado] : COLORES.pendiente,
      }),
    );
  }
}
