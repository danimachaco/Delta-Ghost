import { Service, inject, signal } from '@angular/core';
import { ErrorApi } from '../modelos/error-api';
import { PuntoGps } from '../modelos/ruta';
import { Auth } from './auth';
import { Rutas } from './rutas';

/** Clave de localStorage donde se guardan las carreras que aún no se han podido enviar */
const CLAVE_PENDIENTES = 'ruta-fantasma.carreras-pendientes';

/** Una carrera terminada que todavía no ha llegado al servidor */
export interface CarreraPendiente {
  rutaId: string;
  rutaNombre: string;
  puntos: PuntoGps[];
  /** Cuándo se terminó (ISO) */
  fecha: string;
}

/**
 * Carreras guardadas sin conexión (PS-88).
 *
 * Si al terminar una carrera no hay cobertura (algo normal corriendo por el campo), la carrera
 * no se pierde: se guarda en el móvil (localStorage) y se envía sola en cuanto vuelve la conexión
 * (evento `online` del navegador) o la próxima vez que se abre la app.
 *
 * Solo se descarta una carrera si el servidor la rechaza por estar mal (400, 404, 422): repetirla
 * no la arreglaría. Si el problema es la conexión, el servidor o la sesión, se vuelve a intentar.
 */
@Service()
export class CarrerasPendientes {
  private readonly rutas = inject(Rutas);
  private readonly auth = inject(Auth);

  /** Carreras que esperan a enviarse */
  readonly pendientes = signal<CarreraPendiente[]>(leer());

  private enviando = false;

  /** Empieza a vigilar la conexión y envía lo que hubiera pendiente de otra visita */
  iniciar(): void {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => this.enviar());
    }
    this.enviar();
  }

  /** Guarda una carrera para enviarla más tarde */
  guardar(carrera: CarreraPendiente): void {
    this.pendientes.update((lista) => [...lista, carrera]);
    escribir(this.pendientes());
  }

  /** Intenta enviar todas las carreras pendientes, una detrás de otra */
  enviar(): void {
    if (this.enviando || this.pendientes().length === 0 || !this.auth.estaAutenticado()) {
      return;
    }
    this.enviando = true;
    this.enviarSiguiente([...this.pendientes()]);
  }

  private enviarSiguiente(cola: CarreraPendiente[]): void {
    const carrera = cola.shift();
    if (!carrera) {
      this.enviando = false;
      return;
    }
    this.rutas.subirCarrera(carrera.rutaId, carrera.puntos).subscribe({
      next: () => {
        this.quitar(carrera);
        this.enviarSiguiente(cola);
      },
      error: (error: ErrorApi) => {
        if (esRechazoDefinitivo(error.estado)) {
          // La carrera está mal y el servidor nunca la aceptará: se descarta y se sigue
          this.quitar(carrera);
          this.enviarSiguiente(cola);
        } else {
          // Sin conexión, servidor caído o sesión caducada: se reintentará más tarde
          this.enviando = false;
        }
      },
    });
  }

  private quitar(carrera: CarreraPendiente): void {
    this.pendientes.update((lista) => lista.filter((c) => c !== carrera));
    escribir(this.pendientes());
  }
}

function esRechazoDefinitivo(estado: number): boolean {
  return estado === 400 || estado === 404 || estado === 422;
}

function leer(): CarreraPendiente[] {
  try {
    const texto = localStorage.getItem(CLAVE_PENDIENTES);
    const datos: unknown = texto ? JSON.parse(texto) : [];
    return Array.isArray(datos) ? (datos as CarreraPendiente[]) : [];
  } catch {
    return [];
  }
}

function escribir(lista: CarreraPendiente[]): void {
  try {
    if (lista.length === 0) {
      localStorage.removeItem(CLAVE_PENDIENTES);
    } else {
      localStorage.setItem(CLAVE_PENDIENTES, JSON.stringify(lista));
    }
  } catch {
    // Sin localStorage la carrera pendiente vive hasta cerrar la página
  }
}
