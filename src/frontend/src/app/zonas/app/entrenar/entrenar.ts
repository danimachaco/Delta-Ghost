import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { metrosTotales, segundosObjetivo } from '../../../compartido/utilidades/entreno';
import { formatearDuracion, formatearRitmo } from '../../../compartido/utilidades/rutas';
import { Entrenamiento, TramoEntreno } from '../../../core/modelos/entrenamiento';
import { Entrenamientos } from '../../../core/servicios/entrenamientos';

/** Ritmos para elegir en cada tramo: de 3:30 a 11:00 /km (andar rápido) */
const RITMOS = Array.from({ length: 31 }, (_, i) => 210 + i * 15);

/** Tramo del formulario: km en lugar de metros, que es como piensa un corredor */
interface TramoFormulario {
  km: number;
  ritmo: number;
  nombre: string;
}

/**
 * Entrenamientos personalizados (PS-102, /app/entrenar).
 *
 * Enseña los entrenamientos para empezar a correr y los tuyos, cada uno con una barra de sus
 * tramos (más intensa cuanto más rápido es el tramo). Desde aquí se abre el entrenamiento en el
 * reloj, y se pueden crear entrenamientos propios por tramos: "hasta el km 2 a 7:00, el 3 a 6:30".
 */
@Component({
  imports: [FormsModule, RouterLink],
  selector: 'app-entrenar',
  styleUrl: './entrenar.css',
  templateUrl: './entrenar.html',
})
export class EntrenarPantalla {
  private readonly servicio = inject(Entrenamientos);

  protected readonly ritmos = RITMOS.map((s) => ({ valor: s, texto: formatearRitmo(s) }));

  protected readonly tarjetas = computed(() =>
    [...this.servicio.todos()].map((e) => this.tarjeta(e)),
  );

  // ---- Crear un entrenamiento propio ----
  protected readonly creando = signal(false);
  protected nombre = '';
  protected readonly tramos = signal<TramoFormulario[]>([]);
  protected readonly error = signal('');
  protected readonly resumenNuevo = computed(() => {
    const tramos = this.aTramos(this.tramos());
    return `${formatearKm(metrosTotales(tramos))} · unos ${formatearDuracion(segundosObjetivo(tramos))}`;
  });

  protected abrirCreador(): void {
    this.nombre = '';
    this.tramos.set([
      { km: 2, ritmo: 420, nombre: 'Suave' },
      { km: 1, ritmo: 390, nombre: '¡Aprieta!' },
    ]);
    this.error.set('');
    this.creando.set(true);
  }

  protected cancelar(): void {
    this.creando.set(false);
  }

  protected anadirTramo(): void {
    this.tramos.update((lista) => [...lista, { km: 1, ritmo: 420, nombre: '' }]);
  }

  protected quitarTramo(indice: number): void {
    this.tramos.update((lista) => lista.filter((_, i) => i !== indice));
  }

  protected cambiar(indice: number, campo: keyof TramoFormulario, valor: string): void {
    this.tramos.update((lista) =>
      lista.map((t, i) =>
        i === indice ? { ...t, [campo]: campo === 'nombre' ? valor : Number(valor) } : t,
      ),
    );
  }

  protected guardar(): void {
    const nombre = this.nombre.trim();
    const tramos = this.tramos();
    if (!nombre) return this.error.set('Ponle un nombre al entrenamiento.');
    if (tramos.length === 0) return this.error.set('Añade al menos un tramo.');
    if (tramos.some((t) => !(t.km >= 0.1 && t.km <= 42)))
      return this.error.set('Cada tramo tiene que medir entre 0,1 y 42 km.');
    this.servicio.guardar({
      nombre: nombre.slice(0, 40),
      descripcion: this.resumenNuevo(),
      tramos: this.aTramos(tramos),
    });
    this.creando.set(false);
  }

  protected borrar(id: string): void {
    this.servicio.borrar(id);
  }

  private aTramos(lista: TramoFormulario[]): TramoEntreno[] {
    return lista.map((t, i) => ({
      metros: Math.round(t.km * 1000),
      ritmoSegundosKm: t.ritmo,
      nombre: t.nombre.trim() || `Tramo ${i + 1}`,
    }));
  }

  /** Tarjeta lista para pintar, con los segmentos de la barra de tramos */
  private tarjeta(e: Entrenamiento) {
    const total = metrosTotales(e.tramos) || 1;
    const rapido = Math.min(...e.tramos.map((t) => t.ritmoSegundosKm));
    const lento = Math.max(...e.tramos.map((t) => t.ritmoSegundosKm));
    return {
      id: e.id,
      emoji: e.emoji,
      nombre: e.nombre,
      descripcion: e.descripcion,
      nivel: e.nivel,
      propio: e.nivel === 'propio',
      datos: `${formatearKm(total)} · ${e.tramos.length} ${e.tramos.length === 1 ? 'tramo' : 'tramos'} · ~${formatearDuracion(segundosObjetivo(e.tramos))}`,
      segmentos: e.tramos.map((t) => ({
        ancho: (t.metros / total) * 100,
        // Más opaco cuanto más rápido: se ve de un vistazo dónde hay que apretar
        intensidad:
          lento === rapido ? 1 : 0.35 + (0.65 * (lento - t.ritmoSegundosKm)) / (lento - rapido),
        titulo: `${t.nombre}: ${formatearKm(t.metros)} a ${formatearRitmo(t.ritmoSegundosKm)}`,
      })),
    };
  }
}

function formatearKm(metros: number): string {
  return `${(metros / 1000).toFixed(1).replace('.', ',')} km`;
}
