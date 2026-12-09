import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { Amistad, Solicitudes } from '../modelos/amigo';
import { Api } from './api';

/**
 * Servicio de amigos: habla con /api/amigos del backend (PS-56) a través del servicio Api.
 * Todas las peticiones necesitan sesión iniciada (el authInterceptor añade el token).
 */
@Service()
export class Amigos {
  private readonly api = inject(Api);

  /** Tus amigos, del más reciente al más antiguo → GET /api/amigos */
  listar(): Observable<Amistad[]> {
    return this.api.get<Amistad[]>('amigos');
  }

  /** Solicitudes pendientes recibidas y enviadas → GET /api/amigos/solicitudes */
  solicitudes(): Observable<Solicitudes> {
    return this.api.get<Solicitudes>('amigos/solicitudes');
  }

  /**
   * Envía una solicitud de amistad → POST /api/amigos/solicitudes. Desde la PS-95 se puede escribir
   * el nombre de usuario ("luis_1234" o "@luis_1234"), el ID de la app ("#42") o el email.
   * Si esa persona ya te la había enviado, la respuesta llega ya como ACEPTADA.
   */
  enviar(usuario: string): Observable<Amistad> {
    return this.api.post<Amistad>('amigos/solicitudes', { usuario });
  }

  /** Acepta una solicitud recibida → POST /api/amigos/solicitudes/{id}/aceptar */
  aceptar(id: string): Observable<Amistad> {
    return this.api.post<Amistad>(`amigos/solicitudes/${encodeURIComponent(id)}/aceptar`, {});
  }
}
