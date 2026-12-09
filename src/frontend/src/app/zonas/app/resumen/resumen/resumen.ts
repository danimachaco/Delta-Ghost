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
import { MapaVivo } from '../../../../compartido/componentes/mapa-vivo/mapa-vivo';
import {
  calcularDesnivel,
  parcialesPorKm,
  perfilAltura,
} from '../../../../compartido/utilidades/resumen-carrera';
import { formatearRitmo } from '../../../../compartido/utilidades/rutas';
import { MapaSectores } from '../../../../compartido/componentes/mapa-sectores/mapa-sectores/mapa-sectores';
import { CIRCUITO_EJEMPLO } from '../../../../core/servicios/circuito-ejemplo';
import { sectoresDesdeCarrera } from '../../../../core/servicios/sectores-mapa';
import { CarreraService } from '../../../../core/servicios/carreras';

/** Pantalla de resumen que aparece al terminar una carrera (HU-50). */
@Component({
  imports: [RouterLink, MapaSectores, Grafico, MapaVivo],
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

  /** Tu tiempo total: el del cronómetro (PS-98) o, en carreras antiguas, la suma de los sectores */
  private readonly segundosTotales = computed(
    () => this.carrera().tiempoTotalSegundos ?? tiempoTotal(this.carrera()),
  );
  protected readonly tiempo = computed(() => formatearTiempo(this.segundosTotales()));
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

  // ---- PS-98: resumen al estilo de Strava ----

  /** Lo que has corrido de verdad (la línea del mapa) */
  protected readonly recorrido = computed(() => this.carrera().recorrido ?? []);
  /** La ruta que tocaba correr, en discontinua debajo de tu línea */
  protected readonly rutaPlan = computed(() => this.carrera().puntos ?? []);
  protected readonly hayMapa = computed(
    () => this.recorrido().length > 1 || this.rutaPlan().length > 1,
  );

  /** "martes, 9 de diciembre · 18:30" */
  protected readonly cuando = computed(() => {
    const fecha = this.carrera().fecha;
    if (!fecha) return null;
    return new Intl.DateTimeFormat('es-ES', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      hour: '2-digit',
      minute: '2-digit',
    })
      .format(new Date(fecha))
      // "miércoles, 9 de diciembre, 18:30" → "miércoles, 9 de diciembre · 18:30"
      .replace(/,([^,]*)$/, ' ·$1');
  });

  protected readonly desnivel = computed(() => calcularDesnivel(this.recorrido()));

  /** Cifras principales, como la cabecera de una actividad de Strava */
  protected readonly cifras = computed(() => {
    const metros = this.metros();
    const segundos = this.segundosTotales();
    const ritmo = metros > 0 ? (segundos / metros) * 1000 : null;
    const kmh = segundos > 0 ? metros / 1000 / (segundos / 3600) : 0;
    const ganados = this.carrera().sectores.filter((s) => sectorMejor(s)).length;
    const desnivel = this.desnivel();
    return [
      { emoji: '📏', nombre: 'Distancia', valor: `${this.distanciaKm()} km` },
      { emoji: '⏱️', nombre: 'Tiempo', valor: this.tiempo() },
      { emoji: '💨', nombre: 'Ritmo medio', valor: formatearRitmo(ritmo) },
      { emoji: '🚀', nombre: 'Velocidad media', valor: `${kmh.toFixed(1).replace('.', ',')} km/h` },
      { emoji: '⛰️', nombre: 'Desnivel +', valor: desnivel ? `${desnivel.subida} m` : '—' },
      {
        emoji: '👻',
        nombre: 'Sectores ganados',
        valor: `${ganados} de ${this.carrera().sectores.length}`,
      },
    ];
  });

  /** Parciales por km con una barra proporcional (la más larga = el km más rápido) */
  protected readonly parciales = computed(() => {
    const lista = parcialesPorKm(this.recorrido());
    if (lista.length === 0) return [];
    const mejor = Math.min(...lista.map((p) => p.ritmoSegundosKm));
    const peor = Math.max(...lista.map((p) => p.ritmoSegundosKm));
    return lista.map((p) => ({
      km: p.metros < 1000 ? `${(p.metros / 1000).toFixed(1).replace('.', ',')}` : String(p.km),
      ritmo: formatearRitmo(p.ritmoSegundosKm),
      // Barra entre el 45 % (el km más lento) y el 100 % (el más rápido)
      ancho: peor === mejor ? 100 : 45 + (55 * (peor - p.ritmoSegundosKm)) / (peor - mejor),
      masRapido: lista.length > 1 && p.ritmoSegundosKm === mejor,
    }));
  });

  // Perfil de altura (gráfico de línea)
  private readonly perfil = computed(() => perfilAltura(this.recorrido()));
  protected readonly hayPerfil = computed(() => this.perfil().length > 1);
  protected readonly etiquetasPerfil = computed(() =>
    this.perfil().map((p) => `${p.km.toFixed(1).replace('.', ',')} km`),
  );
  protected readonly alturasPerfil = computed(() => this.perfil().map((p) => p.altitud));
  protected readonly formatoAltura = (metros: number) => `${Math.round(metros)} m`;
  protected readonly descripcionPerfil = computed(() => {
    const d = this.desnivel();
    return d
      ? `Perfil de altura: de ${d.minima} m a ${d.maxima} m, con ${d.subida} m de subida y ${d.bajada} m de bajada`
      : 'Perfil de altura';
  });
}
