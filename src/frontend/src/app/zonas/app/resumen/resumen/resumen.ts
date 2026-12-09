import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  diferenciaSector,
  diferenciaTotal,
  mejoraSombra,
  sectorMejor,
  tiempoTotal,
} from '../../../../compartido/utilidades/carrera';
import {
  formatearDiferencia,
  formatearTiempo,
} from '../../../../compartido/utilidades/formato-tiempo';
import { DISTANCIA_SECTOR_METROS } from '../../../../core/modelos/carrera';
import { Carrera } from '../../../../core/modelos/carrera';
import { Grafico } from '../../../../compartido/componentes/grafico/grafico';
import { MapaSectores } from '../../../../compartido/componentes/mapa-sectores/mapa-sectores/mapa-sectores';
import { CIRCUITO_EJEMPLO } from '../../../../core/servicios/circuito-ejemplo';
import { sectoresDesdeCarrera } from '../../../../core/servicios/sectores-mapa';
import { CarreraService } from '../../../../core/servicios/carreras';

/** Pantalla de resumen que aparece al terminar una carrera (HU-50). */
@Component({
  imports: [RouterLink, MapaSectores, Grafico],
  selector: 'app-resumen',
  styleUrl: './resumen.css',
  templateUrl: './resumen.html',
})
export class Resumen {
  private readonly carreras = inject(CarreraService);

  /** true si hay una carrera terminada que enseñar. Entrando directo a /app/resumen no la hay (PS-88). */
  protected readonly hayCarrera = computed(() => this.carreras.ultimaCarrera() !== null);

  /** Última carrera terminada (vacía si todavía no se ha corrido ninguna) */
  protected readonly carrera = computed<Carrera>(
    () => this.carreras.ultimaCarrera() ?? { rutaNombre: '', sectores: [] },
  );

  protected readonly tiempo = computed(() => formatearTiempo(tiempoTotal(this.carrera())));
  protected readonly diferencia = computed(() =>
    formatearDiferencia(diferenciaTotal(this.carrera())),
  );
  protected readonly mejoro = computed(() => mejoraSombra(this.carrera()));

  /** Metros de la ruta: los de verdad o, en una carrera antigua sin ellos, 500 m por sector */
  private readonly metros = computed(
    () =>
      this.carrera().distanciaMetros ?? this.carrera().sectores.length * DISTANCIA_SECTOR_METROS,
  );

  /** Distancia total en km, por ejemplo "2,5" */
  protected readonly distanciaKm = computed(() =>
    (this.metros() / 1000).toFixed(1).replace('.', ','),
  );

  /** Una fila por sector, con los textos ya formateados */
  protected readonly filas = computed(() =>
    this.carrera().sectores.map((s) => ({
      indice: s.indice,
      tiempo: formatearTiempo(s.tiempoSegundos),
      diferencia: formatearDiferencia(diferenciaSector(s)),
      mejor: sectorMejor(s),
    })),
  );

  /**
   * Sectores para el mapa: los tiempos de la carrera sobre el recorrido de verdad (PS-88). Antes
   * siempre se dibujaba el recorrido de ejemplo, fuera cual fuera la ruta corrida.
   */
  protected readonly sectoresMapa = computed(() => {
    const carrera = this.carrera();
    const puntos = carrera.puntos && carrera.puntos.length >= 2 ? carrera.puntos : null;
    if (!puntos) {
      return sectoresDesdeCarrera(carrera, CIRCUITO_EJEMPLO);
    }
    // La ruta se reparte en tantos tramos iguales como sectores tiene la carrera
    const largo = this.metros() / Math.max(1, carrera.sectores.length);
    return sectoresDesdeCarrera(carrera, puntos, largo);
  });

  // ---- PS-88: gráfico de tus sectores frente a los de la sombra ----
  protected readonly etiquetasSectores = computed(() =>
    this.carrera().sectores.map((s) => `Sector ${s.indice}`),
  );
  protected readonly tiemposTuyos = computed(() =>
    this.carrera().sectores.map((s) => Math.round(s.tiempoSegundos * 10) / 10),
  );
  protected readonly tiemposSombra = computed(() => ({
    nombre: 'Sombra',
    valores: this.carrera().sectores.map((s) => Math.round(s.sombraSegundos * 10) / 10),
  }));
  protected readonly formatoTiempo = (segundos: number) => formatearTiempo(segundos);
  protected readonly descripcionSectores = computed(
    () =>
      'Tus tiempos frente a los de la sombra por sector: ' +
      this.carrera()
        .sectores.map(
          (s) =>
            `sector ${s.indice}, tú ${formatearTiempo(s.tiempoSegundos)} y la sombra ${formatearTiempo(s.sombraSegundos)}`,
        )
        .join('; '),
  );
}
