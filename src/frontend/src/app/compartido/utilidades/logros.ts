import { Estadisticas } from '../../core/modelos/estadisticas';

/** Nivel de la medalla, como en el podio */
export type NivelLogro = 'bronce' | 'plata' | 'oro';

/** Un logro de la app, conseguido o no */
export interface Logro {
  id: string;
  emoji: string;
  nombre: string;
  /** Qué hay que hacer para conseguirlo */
  descripcion: string;
  nivel: NivelLogro;
  conseguido: boolean;
  /** Progreso hacia el logro, de 0 a 1 (1 si ya está conseguido) */
  progreso: number;
  /** "3 / 5 carreras", para enseñar debajo de la barra */
  textoProgreso: string;
}

/** Definición de un logro: cuánto llevas y cuánto hace falta */
interface Definicion {
  id: string;
  emoji: string;
  nombre: string;
  descripcion: string;
  nivel: NivelLogro;
  /** Lo que llevas, sacado de tus estadísticas */
  valor: (e: Estadisticas) => number;
  meta: number;
  /** Cómo se escribe el progreso ("3 / 5 carreras") */
  unidad: (valor: number, meta: number) => string;
}

const KM = (metros: number) => metros / 1000;
const km = (v: number, m: number) => `${formatear(v)} / ${formatear(m)} km`;
const veces = (palabra: string) => (v: number, m: number) => `${Math.floor(v)} / ${m} ${palabra}`;

function formatear(numero: number): string {
  return (Math.floor(numero * 10) / 10).toLocaleString('es-ES', { maximumFractionDigits: 1 });
}

/** Tu mejor ritmo en s/km; si aún no tienes, un valor imposible de cumplir */
const mejorRitmo = (e: Estadisticas) => e.resumen.mejorRitmoSegundosKm ?? Number.POSITIVE_INFINITY;
/** Semanas en las que has corrido 3 veces o más */
const semanasConstantes = (e: Estadisticas) => e.semanas.filter((s) => s.carreras >= 3).length;
/** Mayor mejora (en segundos) que has conseguido en alguna ruta frente a tu primera vez */
const mayorMejora = (e: Estadisticas) => Math.max(0, ...e.rutas.map((r) => r.mejoraSegundos));

/**
 * Logros de Ruta Fantasma (PS-94), como las medallas de Strava: se calculan con tus estadísticas
 * (GET /api/estadisticas, PS-75), así no hace falta guardarlos en el servidor y siempre están al día.
 * Van de los más fáciles (bronce) a los más difíciles (oro).
 */
const DEFINICIONES: Definicion[] = [
  {
    id: 'primera',
    emoji: '👟',
    nombre: 'Primera zancada',
    descripcion: 'Termina tu primera carrera',
    nivel: 'bronce',
    valor: (e) => e.resumen.carreras,
    meta: 1,
    unidad: veces('carrera'),
  },
  {
    id: 'constante',
    emoji: '🔁',
    nombre: 'Constancia',
    descripcion: 'Corre 5 carreras',
    nivel: 'bronce',
    valor: (e) => e.resumen.carreras,
    meta: 5,
    unidad: veces('carreras'),
  },
  {
    id: '5k',
    emoji: '🥉',
    nombre: 'Primeros 5K',
    descripcion: 'Suma 5 km corriendo',
    nivel: 'bronce',
    valor: (e) => KM(e.resumen.distanciaTotalMetros),
    meta: 5,
    unidad: km,
  },
  {
    id: 'explorador',
    emoji: '🧭',
    nombre: 'Explorador',
    descripcion: 'Corre 3 rutas distintas',
    nivel: 'bronce',
    valor: (e) => e.resumen.rutasCorridas,
    meta: 3,
    unidad: veces('rutas'),
  },
  {
    id: 'sombra',
    emoji: '👻',
    nombre: 'Cazafantasmas',
    descripcion: 'Bate tu primera marca en una ruta',
    nivel: 'plata',
    valor: (e) => (mayorMejora(e) > 0 ? 1 : 0),
    meta: 1,
    unidad: veces('ruta mejorada'),
  },
  {
    id: '10k',
    emoji: '🥈',
    nombre: 'Diez mil',
    descripcion: 'Suma 10 km corriendo',
    nivel: 'plata',
    valor: (e) => KM(e.resumen.distanciaTotalMetros),
    meta: 10,
    unidad: km,
  },
  {
    id: 'semana',
    emoji: '🔥',
    nombre: 'Semana de fuego',
    descripcion: 'Corre 3 veces en una misma semana',
    nivel: 'plata',
    valor: (e) => semanasConstantes(e),
    meta: 1,
    unidad: veces('semana'),
  },
  {
    id: 'fondo',
    emoji: '🏃',
    nombre: 'Fondista',
    descripcion: 'Haz una carrera de 5 km o más',
    nivel: 'plata',
    valor: (e) => KM(e.resumen.carreraMasLargaMetros),
    meta: 5,
    unidad: km,
  },
  {
    id: 'media',
    emoji: '🥇',
    nombre: 'Media maratón',
    descripcion: 'Suma 21,1 km corriendo',
    nivel: 'oro',
    valor: (e) => KM(e.resumen.distanciaTotalMetros),
    meta: 21.1,
    unidad: km,
  },
  {
    id: 'imparable',
    emoji: '⚡',
    nombre: 'Imparable',
    descripcion: 'Corre 25 carreras',
    nivel: 'oro',
    valor: (e) => e.resumen.carreras,
    meta: 25,
    unidad: veces('carreras'),
  },
  {
    id: 'rayo',
    emoji: '🚀',
    nombre: 'Rayo',
    descripcion: 'Baja de 5:00 min/km en una carrera',
    nivel: 'oro',
    valor: (e) => (mejorRitmo(e) <= 300 ? 1 : 0),
    meta: 1,
    unidad: veces('carrera'),
  },
  {
    id: 'maraton',
    emoji: '🏆',
    nombre: 'Maratoniano',
    descripcion: 'Suma 42,2 km corriendo',
    nivel: 'oro',
    valor: (e) => KM(e.resumen.distanciaTotalMetros),
    meta: 42.2,
    unidad: km,
  },
];

/** Todos los logros con tu progreso, primero los conseguidos y después los que tienes más cerca */
export function calcularLogros(estadisticas: Estadisticas | null): Logro[] {
  const logros = DEFINICIONES.map((d) => {
    const valor = estadisticas ? Math.max(0, d.valor(estadisticas)) : 0;
    const progreso = Math.min(1, valor / d.meta);
    return {
      id: d.id,
      emoji: d.emoji,
      nombre: d.nombre,
      descripcion: d.descripcion,
      nivel: d.nivel,
      conseguido: progreso >= 1,
      progreso,
      textoProgreso: d.unidad(Math.min(valor, d.meta), d.meta),
    };
  });
  return [
    ...logros.filter((l) => l.conseguido),
    ...logros.filter((l) => !l.conseguido).sort((a, b) => b.progreso - a.progreso),
  ];
}
