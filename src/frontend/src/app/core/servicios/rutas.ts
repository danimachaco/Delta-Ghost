import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { CarreraGuardada, NuevaRuta, PuntoGps, Ruta } from '../modelos/ruta';
import { Sombra, TipoSombra } from '../modelos/sombra';
import { MejoresSectores } from '../modelos/mejores-sectores';
import { Api } from './api';

/**
 * Servicio de rutas: habla con /api/rutas del backend a través del servicio Api.
 * Lee rutas y guarda las nuevas; editar y borrar se añadirán cuando haya pantallas para ello.
 */
@Service()
export class Rutas {
  private readonly api = inject(Api);

  /** Todas las rutas guardadas → GET /api/rutas */
  listar(): Observable<Ruta[]> {
    return this.api.get<Ruta[]>('rutas');
  }

  /** Rutas de tus amigos para correrlas, con su autor → GET /api/rutas/amigos (PS-101) */
  deAmigos(): Observable<Ruta[]> {
    return this.api.get<Ruta[]>('rutas/amigos');
  }

  /** Una ruta concreta → GET /api/rutas/{id} */
  obtener(id: string): Observable<Ruta> {
    return this.api.get<Ruta>(`rutas/${encodeURIComponent(id)}`);
  }

  /**
   * Sombra de una ruta con el tiempo de cada sector → GET /api/rutas/{id}/sombra?tipo=…
   * Sin tipo (o con MEJOR) devuelve la mejor marca; ULTIMA y ORIGINAL se piden con `?tipo=` (PS-70).
   */
  sombra(id: string, tipo: TipoSombra = 'MEJOR', corredorId?: string): Observable<Sombra> {
    return this.api.get<Sombra>(
      `rutas/${encodeURIComponent(id)}/sombra`,
      tipo === 'MEJOR' ? undefined : corredorId ? { tipo, corredorId } : { tipo },
    );
  }

  /**
   * Mejor tiempo de cada sector entre todos los corredores de la ruta → GET
   * /api/rutas/{id}/sectores/mejores (PS-67). El reloj lo usa para el destello morado (PS-90).
   */
  mejoresSectores(id: string): Observable<MejoresSectores> {
    return this.api.get<MejoresSectores>(`rutas/${encodeURIComponent(id)}/sectores/mejores`);
  }

  /** Guarda una ruta nueva con sus puntos → POST /api/rutas (necesita sesión iniciada) */
  crear(ruta: NuevaRuta): Observable<Ruta> {
    return this.api.post<Ruta>('rutas', ruta);
  }

  /**
   * Guarda una carrera corrida sobre una ruta → POST /api/rutas/{id}/carreras (PS-33).
   * El backend decide si es la nueva sombra (`mejorMarca`). Necesita al menos 2 puntos.
   */
  subirCarrera(rutaId: string, puntos: PuntoGps[]): Observable<CarreraGuardada> {
    return this.api.post<CarreraGuardada>(`rutas/${encodeURIComponent(rutaId)}/carreras`, {
      puntos,
    });
  }
}
