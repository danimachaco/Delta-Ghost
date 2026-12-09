import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SimulacionCarrera } from '../simulacion/simulacion-carrera';

/**
 * Página principal de la web pública (PS-103): presenta Ruta Fantasma a quien no la conoce.
 *
 * Eslogan, un reloj animado con tú y tu sombra, cómo funciona, cómo funcionan los sectores (con
 * fotos del reloj), una carrera simulada sobre el mapa con su resumen y todo lo que trae la app.
 */
@Component({
  imports: [RouterLink, SimulacionCarrera],
  selector: 'app-web-inicio',
  styleUrl: './web-inicio.css',
  templateUrl: './web-inicio.html',
})
export class WebInicio {
  /** Camino que recorren los dos puntos del reloj animado (una ruta con curvas, no un círculo) */
  protected readonly camino =
    'M100 24 C 128 18, 140 40, 160 46 S 182 92, 168 112 S 176 160, 140 168 S 96 184, 70 166 S 22 150, 30 112 S 40 70, 62 52 S 80 28, 100 24 Z';

  protected readonly pasos = [
    {
      emoji: '📍',
      titulo: 'Graba o dibuja tu ruta',
      texto: 'Sal a correr con el GPS, dibújala en el mapa o elige la de un amigo.',
    },
    {
      emoji: '👻',
      titulo: 'Corre contra tu sombra',
      texto: 'Tu mejor marca corre contigo como un segundo punto en la pantalla del reloj.',
    },
    {
      emoji: '🏁',
      titulo: 'Gana sector a sector',
      texto:
        'En cada sector sabes si vas por delante o por detrás. Si la bates, es tu nueva sombra.',
    },
  ];

  /** Lo que trae la app, para la cuadrícula de funciones */
  protected readonly funciones = [
    {
      emoji: '⌚',
      titulo: 'Reloj con sombra',
      texto: 'Tú y tu sombra en la misma pantalla, con la diferencia en segundos.',
    },
    {
      emoji: '🗺️',
      titulo: 'GPS con mapa',
      texto: 'Ves tu recorrido en vivo y la calidad de la señal antes de salir.',
    },
    {
      emoji: '📊',
      titulo: 'Resumen como Strava',
      texto: 'Mapa de lo que has corrido, parciales por km, desnivel y sectores.',
    },
    {
      emoji: '🏆',
      titulo: 'Rankings y retos',
      texto: 'Podio de cada ruta y un botón para correr contra la sombra de otro.',
    },
    {
      emoji: '👑',
      titulo: 'Leyenda local',
      texto: 'Corona para quien más veces corre una ruta en 90 días.',
    },
    {
      emoji: '🎯',
      titulo: 'Entrenamientos',
      texto: 'Planes por tramos para empezar: el reloj te dice si acelerar o frenar.',
    },
    {
      emoji: '✏️',
      titulo: 'Dibuja tu ruta',
      texto: 'Marca el recorrido en el mapa, elige un ritmo y sal a batirlo.',
    },
    {
      emoji: '👥',
      titulo: 'Amigos',
      texto: 'Añádelos por su usuario y corre sus rutas contra sus marcas.',
    },
    {
      emoji: '🥇',
      titulo: 'Logros y medallas',
      texto: 'Doce medallas de bronce, plata y oro que se ganan corriendo.',
    },
    {
      emoji: '🔁',
      titulo: 'Vuelta rápida',
      texto: '¿Corres en pista? Cada vuelta es un sector, como en un circuito.',
    },
  ];
}
