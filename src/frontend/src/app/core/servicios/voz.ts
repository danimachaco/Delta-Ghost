import { Service, signal } from '@angular/core';

/** Clave de localStorage donde se recuerda si el corredor quiere los avisos por voz */
const CLAVE_VOZ = 'ruta-fantasma.voz';

/**
 * Avisos por voz (PS-90): el móvil dice en voz alta cómo ha ido cada sector o cada vuelta,
 * como el ingeniero de carrera por la radio en la F1. Corriendo es más cómodo oírlo que mirar
 * la pantalla.
 *
 * Usa la síntesis de voz del propio navegador (Web Speech API), sin librerías ni conexión.
 * Si el navegador no la tiene, `disponible` es false y `decir()` no hace nada.
 * El corredor la puede apagar; la elección se recuerda entre visitas.
 */
@Service()
export class Voz {
  /** true si el navegador sabe hablar */
  readonly disponible = typeof window !== 'undefined' && 'speechSynthesis' in window;

  /** true si el corredor quiere oír los avisos (por defecto, sí) */
  readonly activa = signal(leerPreferencia());

  /** Enciende o apaga los avisos por voz y lo recuerda */
  cambiar(activa: boolean): void {
    this.activa.set(activa);
    try {
      localStorage.setItem(CLAVE_VOZ, activa ? 'si' : 'no');
    } catch {
      // Sin localStorage (modo privado…) la preferencia dura hasta recargar
    }
    if (!activa) {
      this.callar();
    }
  }

  /**
   * Dice un texto en español. Si todavía estaba diciendo el aviso anterior, lo corta:
   * el aviso nuevo siempre es más importante que el viejo.
   */
  decir(texto: string): void {
    if (!this.disponible || !this.activa() || !texto) {
      return;
    }
    const frase = new SpeechSynthesisUtterance(texto);
    frase.lang = 'es-ES';
    frase.rate = 1.05;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(frase);
  }

  /** Corta lo que se esté diciendo */
  callar(): void {
    if (this.disponible) {
      window.speechSynthesis.cancel();
    }
  }
}

function leerPreferencia(): boolean {
  try {
    return localStorage.getItem(CLAVE_VOZ) !== 'no';
  } catch {
    return true;
  }
}

/**
 * Segundos con una cifra decimal y coma, como se dicen en español: 3.24 → "3,2".
 * Si la cifra es entera se dice sin decimales: 3.0 → "3".
 */
export function segundosParaDecir(segundos: number): string {
  const redondeado = Math.round(Math.abs(segundos) * 10) / 10;
  const texto = Number.isInteger(redondeado) ? String(redondeado) : redondeado.toFixed(1);
  return texto.replace('.', ',');
}

/** "1 segundo" o "3,2 segundos" */
export function cuantosSegundos(segundos: number): string {
  const texto = segundosParaDecir(segundos);
  return `${texto} ${texto === '1' ? 'segundo' : 'segundos'}`;
}
