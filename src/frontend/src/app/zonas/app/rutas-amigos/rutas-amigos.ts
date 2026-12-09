import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MapaVivo } from '../../../compartido/componentes/mapa-vivo/mapa-vivo';
import {
  distanciaKm,
  duracionSegundos,
  formatearDuracion,
  formatearKm,
} from '../../../compartido/utilidades/rutas';
import { ErrorApi } from '../../../core/modelos/error-api';
import { Ruta } from '../../../core/modelos/ruta';
import { Rutas } from '../../../core/servicios/rutas';

/** Estados de la pantalla */
type Estado = 'cargando' | 'error' | 'listo';

/**
 * Rutas de tus amigos (PS-101, /app/rutas-amigos).
 *
 * Lista las rutas que han creado tus amigos (GET /api/rutas/amigos) con un mapa de la que tienes
 * elegida. Desde cada una puedes correrla contra su sombra en el reloj o ver su ranking.
 * Solo salen rutas de amigos: la ubicación de las rutas no se enseña a desconocidos.
 */
@Component({
  imports: [RouterLink, MapaVivo],
  selector: 'app-rutas-amigos',
  styleUrl: './rutas-amigos.css',
  templateUrl: './rutas-amigos.html',
})
export class RutasAmigos implements OnInit {
  private readonly rutas = inject(Rutas);

  protected readonly estado = signal<Estado>('cargando');
  protected readonly mensajeError = signal('');
  private readonly lista = signal<Ruta[]>([]);
  /** Ruta que se ve en el mapa (la primera al cargar) */
  protected readonly elegidaId = signal<string | null>(null);

  protected readonly filas = computed(() =>
    this.lista().map((ruta) => ({
      id: ruta.id,
      nombre: ruta.nombre,
      autor: ruta.autor?.nombre ?? 'Un amigo',
      distancia: formatearKm(distanciaKm(ruta.puntos)),
      sombra: formatearDuracion(duracionSegundos(ruta.puntos)),
    })),
  );

  /** Puntos de la ruta elegida, para el mapa */
  protected readonly puntosElegida = computed(
    () => this.lista().find((r) => r.id === this.elegidaId())?.puntos ?? [],
  );
  protected readonly nombreElegida = computed(
    () => this.filas().find((r) => r.id === this.elegidaId())?.nombre ?? '',
  );

  protected readonly esqueletos = [1, 2, 3];

  ngOnInit(): void {
    this.cargar();
  }

  protected cargar(): void {
    this.estado.set('cargando');
    this.rutas.deAmigos().subscribe({
      next: (rutas) => {
        this.lista.set(rutas);
        this.elegidaId.set(rutas[0]?.id ?? null);
        this.estado.set('listo');
      },
      error: (error: ErrorApi) => {
        this.mensajeError.set(
          error.estado === 404
            ? 'El servidor todavía no tiene las rutas de amigos.'
            : error.mensaje,
        );
        this.estado.set('error');
      },
    });
  }

  protected elegir(id: string): void {
    this.elegidaId.set(id);
  }
}
