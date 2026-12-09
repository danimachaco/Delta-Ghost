import { Injectable, signal } from '@angular/core';
import { Entrenamiento, TramoEntreno } from '../modelos/entrenamiento';

/** Clave de localStorage donde se guardan tus entrenamientos propios */
const CLAVE = 'ruta-fantasma.entrenamientos';

const tramo = (metros: number, ritmoSegundosKm: number, nombre: string): TramoEntreno => ({
  metros,
  ritmoSegundosKm,
  nombre,
});

/** Series que se repiten: [correr, recuperar] × veces */
const repetir = (veces: number, ...tramos: TramoEntreno[]) =>
  Array.from({ length: veces }, () => tramos).flat();

/**
 * Entrenamientos ya hechos, pensados para quien empieza a correr (PS-102). Los ritmos son
 * cómodos: lo importante al principio es la constancia, no la velocidad.
 */
export const ENTRENAMIENTOS_BASE: readonly Entrenamiento[] = [
  {
    id: 'primeros-3k',
    nombre: 'Mis primeros 3 km',
    emoji: '🐣',
    descripcion: 'Dos km suaves para soltarte y el tercero apretando un poco.',
    nivel: 'principiante',
    tramos: [tramo(2000, 450, 'Suave, sin agobiarte'), tramo(1000, 420, '¡Ahora aprieta!')],
  },
  {
    id: 'correr-andar',
    nombre: 'Correr y andar',
    emoji: '🚶',
    descripcion: '5 veces: 400 m corriendo y 200 m andando para recuperar. 3 km en total.',
    nivel: 'principiante',
    tramos: repetir(5, tramo(400, 420, 'Corre'), tramo(200, 660, 'Anda y recupera')),
  },
  {
    id: 'progresivo-5k',
    nombre: 'Progresivo 5 km',
    emoji: '📈',
    descripcion: 'Cada km un poco más rápido que el anterior: de 7:00 a 6:00 /km.',
    nivel: 'principiante',
    tramos: [
      tramo(1000, 420, 'Km 1 · calienta'),
      tramo(1000, 405, 'Km 2 · un poco más'),
      tramo(1000, 390, 'Km 3 · mantén'),
      tramo(1000, 375, 'Km 4 · aprieta'),
      tramo(1000, 360, 'Km 5 · ¡a tope!'),
    ],
  },
  {
    id: 'tirada-larga',
    nombre: 'Tirada larga 6 km',
    emoji: '🐢',
    descripcion: 'Seis km a ritmo cómodo, tanto que podrías ir hablando.',
    nivel: 'intermedio',
    tramos: [tramo(6000, 435, 'Ritmo cómodo')],
  },
  {
    id: 'series-1k',
    nombre: 'Series de 1 km',
    emoji: '⚡',
    descripcion: 'Calienta, 3 km fuertes con recuperación entre medias y enfría.',
    nivel: 'intermedio',
    tramos: [
      tramo(1000, 420, 'Calentamiento'),
      ...repetir(3, tramo(1000, 345, '¡Serie fuerte!'), tramo(400, 480, 'Recupera')),
      tramo(1000, 450, 'Enfría'),
    ],
  },
];

/**
 * Entrenamientos (PS-102): los predefinidos y los que creas tú, que se guardan en este
 * dispositivo (localStorage). No pasan por el backend: un entrenamiento no es una ruta, se
 * puede hacer en cualquier sitio.
 */
@Injectable({ providedIn: 'root' })
export class Entrenamientos {
  readonly propios = signal<Entrenamiento[]>(leer());

  todos(): Entrenamiento[] {
    return [...ENTRENAMIENTOS_BASE, ...this.propios()];
  }

  obtener(id: string | null): Entrenamiento | null {
    return this.todos().find((e) => e.id === id) ?? null;
  }

  /** Guarda un entrenamiento propio (nuevo o editado) y devuelve su id */
  guardar(datos: Omit<Entrenamiento, 'id' | 'nivel' | 'emoji'> & { id?: string }): string {
    const id = datos.id ?? `propio-${Date.now().toString(36)}`;
    const entreno: Entrenamiento = { ...datos, id, nivel: 'propio', emoji: '🎯' };
    this.propios.update((lista) => [...lista.filter((e) => e.id !== id), entreno]);
    escribir(this.propios());
    return id;
  }

  borrar(id: string): void {
    this.propios.update((lista) => lista.filter((e) => e.id !== id));
    escribir(this.propios());
  }
}

function leer(): Entrenamiento[] {
  try {
    const lista = JSON.parse(localStorage.getItem(CLAVE) ?? '[]') as Entrenamiento[];
    return Array.isArray(lista) ? lista.filter((e) => e?.id && Array.isArray(e.tramos)) : [];
  } catch {
    return [];
  }
}

function escribir(lista: Entrenamiento[]): void {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(lista));
  } catch {
    // Sin almacenamiento (modo privado): el entrenamiento dura lo que dure la sesión
  }
}
