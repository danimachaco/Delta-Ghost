import { inject, Service } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { DatosPerfil, Perfil } from '../modelos/perfil';
import { Api } from './api';
import { Auth } from './auth';

/**
 * Servicio del perfil (PS-94): habla con /api/perfil (PS-93). Al guardar, actualiza también el
 * nombre y el usuario de la sesión, así la cabecera y la pantalla de amigos los enseñan al momento.
 */
@Service()
export class PerfilServicio {
  private readonly api = inject(Api);
  private readonly auth = inject(Auth);

  /** Tu perfil → GET /api/perfil */
  obtener(): Observable<Perfil> {
    return this.api.get<Perfil>('perfil').pipe(tap((perfil) => this.alSesion(perfil)));
  }

  /** Guarda el perfil → PUT /api/perfil */
  guardar(datos: DatosPerfil): Observable<Perfil> {
    return this.api.put<Perfil>('perfil', datos).pipe(tap((perfil) => this.alSesion(perfil)));
  }

  private alSesion(perfil: Perfil): void {
    this.auth.actualizarUsuario({ nombre: perfil.nombre, username: perfil.username });
  }
}
