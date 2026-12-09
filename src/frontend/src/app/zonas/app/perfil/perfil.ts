import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { Icono } from '../../../compartido/componentes/icono/icono';
import { reducirFoto } from '../../../compartido/utilidades/imagen';
import { calcularLogros } from '../../../compartido/utilidades/logros';
import {
  formatearDuracion,
  formatearFecha,
  formatearKm,
  formatearRitmo,
} from '../../../compartido/utilidades/rutas';
import { ErrorApi } from '../../../core/modelos/error-api';
import { Estadisticas } from '../../../core/modelos/estadisticas';
import { DatosPerfil, Perfil } from '../../../core/modelos/perfil';
import { Auth } from '../../../core/servicios/auth';
import { EstadisticasServicio } from '../../../core/servicios/estadisticas';
import { PerfilServicio } from '../../../core/servicios/perfil';

type Estado = 'cargando' | 'error' | 'listo';

/**
 * Perfil del corredor (PS-94, /app/perfil), al estilo de Strava:
 *  - foto, nombre, @usuario, #ID y tu frase;
 *  - tus números (carreras, km, tiempo, rutas, ritmo medio y mejor ritmo) y tu peso, altura e IMC;
 *  - logros con medallas de bronce, plata y oro, con lo que te falta para cada una;
 *  - editar el perfil y accesos a Reloj, GPS y Web.
 * Datos: GET/PUT /api/perfil (PS-93) y GET /api/estadisticas (PS-75).
 */
@Component({
  imports: [ReactiveFormsModule, RouterLink, Icono, DecimalPipe],
  selector: 'app-perfil',
  styleUrl: './perfil.css',
  templateUrl: './perfil.html',
})
export class PerfilPantalla implements OnInit {
  private readonly servicio = inject(PerfilServicio);
  private readonly estadisticasServicio = inject(EstadisticasServicio);
  protected readonly auth = inject(Auth);

  protected readonly estado = signal<Estado>('cargando');
  protected readonly mensajeError = signal('');
  protected readonly perfil = signal<Perfil | null>(null);
  private readonly estadisticas = signal<Estadisticas | null>(null);

  protected readonly editando = signal(false);
  protected readonly guardando = signal(false);
  protected readonly subiendoFoto = signal(false);
  /** Confirmación tras guardar ("Perfil guardado") */
  protected readonly aviso = signal<string | null>(null);
  /** Error al guardar o al subir la foto */
  protected readonly errorAccion = signal<string | null>(null);

  protected readonly formulario = inject(NonNullableFormBuilder).group({
    nombre: ['', [Validators.required, Validators.maxLength(40)]],
    username: ['', [Validators.required, Validators.pattern(/^@?[A-Za-z0-9_.]{3,20}$/)]],
    pesoKg: [null as number | null, [Validators.min(20), Validators.max(300)]],
    alturaCm: [null as number | null, [Validators.min(100), Validators.max(250)]],
    lema: ['', [Validators.maxLength(120)]],
  });

  /** Inicial del nombre para el avatar sin foto */
  protected readonly inicial = computed(
    () => this.perfil()?.nombre.trim().charAt(0).toUpperCase() ?? '?',
  );

  /** "Corriendo desde diciembre de 2026" */
  protected readonly desde = computed(() => {
    const fecha = this.perfil()?.fechaRegistro;
    if (!fecha) return '';
    const texto = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' }).format(
      new Date(fecha),
    );
    return `Corriendo desde ${texto}`;
  });

  /** Tus números, para la cuadrícula de arriba */
  protected readonly cifras = computed(() => {
    const r = this.estadisticas()?.resumen;
    return [
      { emoji: '🏁', nombre: 'Carreras', valor: String(r?.carreras ?? 0) },
      {
        emoji: '📏',
        nombre: 'Distancia',
        valor: formatearKm((r?.distanciaTotalMetros ?? 0) / 1000),
      },
      { emoji: '⏱️', nombre: 'Tiempo', valor: formatearDuracion(r?.tiempoTotalSegundos ?? 0) },
      { emoji: '🗺️', nombre: 'Rutas', valor: String(r?.rutasCorridas ?? 0) },
      {
        emoji: '💨',
        nombre: 'Ritmo medio',
        valor: formatearRitmo(r?.ritmoMedioSegundosKm ?? null),
      },
      {
        emoji: '⚡',
        nombre: 'Mejor ritmo',
        valor: formatearRitmo(r?.mejorRitmoSegundosKm ?? null),
      },
    ];
  });

  /** Peso, altura e índice de masa corporal (si los has puesto) */
  protected readonly cuerpo = computed(() => {
    const p = this.perfil();
    if (!p || (p.pesoKg === null && p.alturaCm === null)) return null;
    const imc =
      p.pesoKg !== null && p.alturaCm !== null ? p.pesoKg / (p.alturaCm / 100) ** 2 : null;
    return {
      peso: p.pesoKg !== null ? `${String(p.pesoKg).replace('.', ',')} kg` : '—',
      altura: p.alturaCm !== null ? `${p.alturaCm} cm` : '—',
      imc: imc !== null ? imc.toFixed(1).replace('.', ',') : '—',
    };
  });

  protected readonly logros = computed(() => calcularLogros(this.estadisticas()));
  protected readonly conseguidos = computed(() => this.logros().filter((l) => l.conseguido).length);

  protected readonly fecha = formatearFecha;

  ngOnInit(): void {
    this.cargar();
  }

  protected cargar(): void {
    this.estado.set('cargando');
    forkJoin({
      perfil: this.servicio.obtener(),
      // Sin estadísticas (servidor antiguo o fallo puntual) el perfil se enseña igual, con ceros
      estadisticas: this.estadisticasServicio.mias().pipe(catchError(() => of(null))),
    }).subscribe({
      next: ({ perfil, estadisticas }) => {
        this.perfil.set(perfil);
        this.estadisticas.set(estadisticas);
        this.estado.set('listo');
      },
      error: (error: ErrorApi) => {
        this.mensajeError.set(error.mensaje);
        this.estado.set('error');
      },
    });
  }

  /** Abre el formulario con los datos actuales */
  protected editar(): void {
    const p = this.perfil();
    if (!p) return;
    this.formulario.reset({
      nombre: p.nombre,
      username: p.username,
      pesoKg: p.pesoKg,
      alturaCm: p.alturaCm,
      lema: p.lema ?? '',
    });
    this.limpiarMensajes();
    this.editando.set(true);
  }

  protected cancelar(): void {
    this.editando.set(false);
  }

  protected guardar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    const valores = this.formulario.getRawValue();
    this.enviar(
      {
        nombre: valores.nombre.trim(),
        username: valores.username.trim(),
        pesoKg: numeroONull(valores.pesoKg),
        alturaCm: numeroONull(valores.alturaCm),
        lema: valores.lema.trim() || null,
        foto: this.perfil()?.foto ?? null,
      },
      'Perfil guardado',
    );
  }

  /** Foto elegida en el móvil: se reduce y se guarda al momento */
  protected async elegirFoto(evento: Event): Promise<void> {
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files?.[0];
    entrada.value = '';
    if (!archivo) return;
    this.limpiarMensajes();
    this.subiendoFoto.set(true);
    try {
      const foto = await reducirFoto(archivo);
      this.enviar({ ...this.datosActuales(), foto }, 'Foto actualizada');
    } catch (error) {
      this.errorAccion.set(
        error instanceof Error ? error.message : 'No se ha podido leer la foto.',
      );
      this.subiendoFoto.set(false);
    }
  }

  protected quitarFoto(): void {
    this.limpiarMensajes();
    this.enviar({ ...this.datosActuales(), foto: null }, 'Foto quitada');
  }

  /** true si el campo tiene errores y el usuario ya lo ha tocado */
  protected mostrarError(campo: keyof typeof this.formulario.controls): boolean {
    const control = this.formulario.controls[campo];
    return control.invalid && control.touched;
  }

  private enviar(datos: DatosPerfil, textoExito: string): void {
    this.guardando.set(true);
    this.servicio.guardar(datos).subscribe({
      next: (perfil) => {
        this.perfil.set(perfil);
        this.aviso.set(textoExito);
        this.editando.set(false);
        this.guardando.set(false);
        this.subiendoFoto.set(false);
      },
      error: (error: ErrorApi) => {
        this.errorAccion.set(error.mensaje);
        this.guardando.set(false);
        this.subiendoFoto.set(false);
      },
    });
  }

  private datosActuales(): DatosPerfil {
    const p = this.perfil()!;
    return {
      nombre: p.nombre,
      username: p.username,
      pesoKg: p.pesoKg,
      alturaCm: p.alturaCm,
      lema: p.lema,
      foto: p.foto,
    };
  }

  private limpiarMensajes(): void {
    this.aviso.set(null);
    this.errorAccion.set(null);
  }
}

/** Un campo numérico vacío del formulario llega como null o "" */
function numeroONull(valor: number | string | null): number | null {
  if (valor === null || valor === '') return null;
  const numero = Number(valor);
  return Number.isFinite(numero) ? numero : null;
}
