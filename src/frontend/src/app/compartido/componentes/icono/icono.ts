import { Component, computed, input } from '@angular/core';

/** Un trazo del icono: una ruta SVG, rellena o solo dibujada con línea */
interface Trazo {
  d: string;
  relleno?: boolean;
}

/** Círculo como ruta SVG (dos arcos), para poder guardarlo todo como `d` */
function circulo(cx: number, cy: number, r: number): string {
  return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
}

/**
 * Dibujos de los iconos en una cuadrícula de 24×24, con trazo de 2 px y puntas redondeadas
 * (el mismo estilo en toda la app). Hechos a mano: sin librerías ni archivos externos.
 */
const ICONOS = {
  rutas: [{ d: 'M9 18l-6 3V6l6-3 6 3 6-3v15l-6 3-6-3z' }, { d: 'M9 3v15M15 6v15' }],
  grabar: [{ d: circulo(12, 12, 9) }, { d: circulo(12, 12, 4), relleno: true }],
  correr: [
    { d: circulo(14, 4.5, 2), relleno: true },
    { d: 'M7 21l3.5-6 3 2.5V22' },
    { d: 'M10.5 15l1.5-6 3 2.5h4' },
    { d: 'M5.5 11.5L8 8.5l4 .5' },
  ],
  amigos: [
    { d: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2' },
    { d: circulo(9, 7, 4) },
    { d: 'M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75' },
  ],
  datos: [{ d: 'M3 3v18h18' }, { d: 'M7 16v-4M12 16V8M17 16V5' }],
  perfil: [{ d: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2' }, { d: circulo(12, 7, 4) }],
  gps: [
    { d: circulo(12, 12, 8) },
    { d: circulo(12, 12, 2.5), relleno: true },
    { d: 'M12 2v3M12 19v3M2 12h3M19 12h3' },
  ],
  reloj: [
    { d: circulo(12, 12, 6) },
    { d: 'M12 9.5V12l1.5 1.5' },
    { d: 'M9 6.6L9.6 2h4.8l.6 4.6M9 17.4l.6 4.6h4.8l.6-4.6' },
  ],
  web: [{ d: circulo(12, 12, 10) }, { d: 'M2 12h20M12 2a15 15 0 0 1 0 20a15 15 0 0 1 0-20' }],
  entrenar: [{ d: circulo(12, 14, 8) }, { d: 'M12 10v4l2.5 2.5M10 2h4M12 2v4' }],
  trofeo: [
    { d: 'M8 21h8M12 17v4' },
    { d: 'M7 4h10v5a5 5 0 0 1-10 0z' },
    { d: 'M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3' },
  ],
  medalla: [{ d: circulo(12, 15, 6) }, { d: 'M8 2l2.5 7.5M16 2l-2.5 7.5M12 12.5v5' }],
  fuego: [
    {
      d: 'M12 22c3.9 0 7-2.9 7-7 0-3.6-2.4-5.9-4-8.5-.6 2-1.8 3.3-3 3.8 0-2.6-1.1-5-3-7.3C8.6 6 5 9 5 15c0 4.1 3.1 7 7 7z',
    },
  ],
  montana: [{ d: 'M3 20l6.5-11 4 6.5 2.5-3.5 5 8z' }],
  camara: [{ d: 'M4 8h3l2-3h6l2 3h3v11H4z' }, { d: circulo(12, 13, 3.5) }],
  pin: [{ d: 'M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z' }, { d: circulo(12, 10, 2.5) }],
  fantasma: [
    {
      d: 'M5 21V10a7 7 0 0 1 14 0v11l-2.3-1.7L14.3 21 12 19.3 9.7 21l-2.4-1.7z',
    },
    { d: circulo(9.5, 10.5, 1), relleno: true },
    { d: circulo(14.5, 10.5, 1), relleno: true },
  ],
  play: [{ d: 'M7 4.5v15l12-7.5z', relleno: true }],
  pausa: [{ d: 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z', relleno: true }],
  parar: [{ d: 'M6 6h12v12H6z', relleno: true }],
  lapiz: [{ d: 'M4 20h4L19 9l-4-4L4 16z' }, { d: 'M13.5 6.5l4 4' }],
  mas: [{ d: 'M12 5v14M5 12h14' }],
  salir: [{ d: 'M10 4H5v16h5' }, { d: 'M14 8l4 4-4 4M18 12H9' }],
  rayo: [{ d: 'M13 2L4 14h7l-1 8 9-12h-7z' }],
  bandera: [{ d: 'M5 22V3' }, { d: 'M5 4h12l-2.5 4L17 12H5' }],
  usuario_mas: [
    { d: 'M15 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2' },
    { d: circulo(8.5, 7, 4) },
    { d: 'M19 8v6M16 11h6' },
  ],
  check: [{ d: 'M5 12.5l4.5 4.5L19 7.5' }],
  ruta_dibujar: [
    { d: circulo(5, 18, 2) },
    { d: circulo(19, 6, 2) },
    { d: 'M7 17c4-1 2-6 6-7s3-2 4.5-2.5' },
  ],
} satisfies Record<string, Trazo[]>;

/** Nombres de los iconos disponibles */
export type NombreIcono = keyof typeof ICONOS;

/**
 * Icono SVG de la app (PS-92). Toma el color del texto (`currentColor`) y el tamaño de la
 * variable CSS `--icono` (24 px por defecto), así se adapta a cualquier botón o menú.
 *
 * Es decorativo (`aria-hidden`): el botón o enlace que lo contiene debe llevar su propio texto o
 * `aria-label`, para que los lectores de pantalla sepan qué hace.
 */
@Component({
  selector: 'app-icono',
  template: `
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      @for (trazo of trazos(); track $index) {
        <path [attr.d]="trazo.d" [attr.fill]="trazo.relleno ? 'currentColor' : null" />
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      flex-shrink: 0;
      width: var(--icono, 24px);
      height: var(--icono, 24px);
    }
    svg {
      width: 100%;
      height: 100%;
    }
  `,
})
export class Icono {
  readonly nombre = input.required<NombreIcono>();

  protected readonly trazos = computed<Trazo[]>(() => ICONOS[this.nombre()]);
}

/** Lista de todos los nombres (para las pruebas) */
export const NOMBRES_ICONOS = Object.keys(ICONOS) as NombreIcono[];
