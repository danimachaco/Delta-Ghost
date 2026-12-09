import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { Icono } from '../../../compartido/componentes/icono/icono';
import { Auth } from '../../../core/servicios/auth';

/**
 * Marco de la app móvil: cabecera con la sesión y accesos rápidos, menú inferior con iconos (PS-92) y,
 * en medio, la pantalla hija que toque (lista de rutas…).
 * El título de la cabecera sale del `data.titulo` de la ruta hija activa (PS-88).
 */
@Component({
  imports: [RouterLink, RouterLinkActive, RouterOutlet, Icono],
  selector: 'app-app-inicio',
  styleUrl: './app-inicio.css',
  templateUrl: './app-inicio.html',
})
export class AppInicio {
  protected readonly auth = inject(Auth);
  private readonly router = inject(Router);

  /** Título de la pantalla hija activa ("Mis rutas", "Amigos", "Ranking"…) */
  protected readonly titulo = toSignal(
    this.router.events.pipe(
      filter((evento) => evento instanceof NavigationEnd),
      map(() => this.tituloActual()),
      startWith(this.tituloActual()),
    ),
    { initialValue: 'Mis rutas' },
  );

  /** Baja hasta la ruta más profunda y lee su título */
  private tituloActual(): string {
    let ruta = this.router.routerState.snapshot.root;
    while (ruta.firstChild) {
      ruta = ruta.firstChild;
    }
    const titulo = ruta.data['titulo'];
    return typeof titulo === 'string' ? titulo : 'Mis rutas';
  }
}
