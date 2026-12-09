import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { Perfil } from '../modelos/perfil';
import { Auth } from './auth';
import { PerfilServicio } from './perfil';

describe('PerfilServicio (PS-94)', () => {
  const perfil: Perfil = {
    id: '12',
    nombre: 'Asier G.',
    email: 'a@a.es',
    username: 'asier_run',
    pesoKg: 70,
    alturaCm: 178,
    lema: null,
    foto: null,
    fechaRegistro: '2026-10-14T10:00:00',
  };

  beforeEach(() => {
    localStorage.setItem(
      'ruta-fantasma.sesion',
      JSON.stringify({ token: 't', usuario: { id: '12', nombre: 'Asier', email: 'a@a.es' } }),
    );
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    localStorage.clear();
  });

  it('obtener() pide GET /api/perfil y pone el usuario al día en la sesión', () => {
    TestBed.inject(PerfilServicio).obtener().subscribe();
    TestBed.inject(HttpTestingController)
      .expectOne({ method: 'GET', url: `${environment.apiUrl}/perfil` })
      .flush(perfil);
    expect(TestBed.inject(Auth).usuario()).toEqual({
      id: '12',
      nombre: 'Asier G.',
      email: 'a@a.es',
      username: 'asier_run',
    });
  });

  it('guardar() envía PUT /api/perfil con los datos', () => {
    const datos = {
      nombre: 'Asier',
      username: 'asier_run',
      pesoKg: 70,
      alturaCm: 178,
      lema: null,
      foto: null,
    };
    TestBed.inject(PerfilServicio).guardar(datos).subscribe();
    const peticion = TestBed.inject(HttpTestingController).expectOne({
      method: 'PUT',
      url: `${environment.apiUrl}/perfil`,
    });
    expect(peticion.request.body).toEqual(datos);
    peticion.flush(perfil);
    // La sesión se guarda también en localStorage, para la próxima visita
    expect(JSON.parse(localStorage.getItem('ruta-fantasma.sesion')!).usuario.username).toBe(
      'asier_run',
    );
  });
});
