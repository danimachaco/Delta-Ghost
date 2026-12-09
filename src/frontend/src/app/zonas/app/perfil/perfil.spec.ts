import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { erroresInterceptor } from '../../../core/interceptores/errores-interceptor';
import { Estadisticas } from '../../../core/modelos/estadisticas';
import { Perfil } from '../../../core/modelos/perfil';
import { PerfilPantalla } from './perfil';

describe('PerfilPantalla (PS-94)', () => {
  let fixture: ComponentFixture<PerfilPantalla>;
  let el: HTMLElement;
  let servidor: HttpTestingController;
  const api = environment.apiUrl;

  const perfil: Perfil = {
    id: '12',
    nombre: 'Asier García',
    email: 'asier@correo.com',
    username: 'asier_4821',
    pesoKg: 70,
    alturaCm: 175,
    lema: 'Cada kilómetro cuenta',
    foto: null,
    fechaRegistro: '2026-10-14T10:00:00',
  };

  const estadisticas: Estadisticas = {
    resumen: {
      carreras: 6,
      rutasCorridas: 2,
      distanciaTotalMetros: 12_400,
      tiempoTotalSegundos: 4_200,
      ritmoMedioSegundosKm: 339,
      mejorRitmoSegundosKm: 310,
      carreraMasLargaMetros: 3_100,
    },
    semanas: [],
    rutas: [],
    evolucion: [],
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PerfilPantalla],
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([erroresInterceptor])),
        provideHttpClientTesting(),
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(PerfilPantalla);
    el = fixture.nativeElement;
    servidor = TestBed.inject(HttpTestingController);
    await fixture.whenStable();
  });

  afterEach(() => servidor.verify());

  async function refrescar(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
  }

  async function cargar(datos = perfil, stats: Estadisticas | null = estadisticas): Promise<void> {
    servidor.expectOne(`${api}/perfil`).flush(datos);
    const peticion = servidor.expectOne(`${api}/estadisticas?semanas=8`);
    if (stats) {
      peticion.flush(stats);
    } else {
      peticion.flush({ error: 'No encontrado' }, { status: 404, statusText: 'Not Found' });
    }
    await refrescar();
  }

  const texto = (selector: string) => el.querySelector(selector)?.textContent?.trim();

  it('enseña la cabecera con la inicial, el usuario, el #ID y la frase', async () => {
    await cargar();
    expect(texto('.cabecera h2')).toBe('Asier García');
    expect(texto('.inicial')).toBe('A');
    expect(texto('.usuario')).toBe('@asier_4821 · #12');
    expect(texto('.lema')).toBe('“Cada kilómetro cuenta”');
    expect(texto('.desde')).toBe('Corriendo desde octubre de 2026');
  });

  it('con foto la enseña con un texto alternativo y deja quitarla', async () => {
    await cargar({ ...perfil, foto: 'data:image/jpeg;base64,AAAA' });
    const img = el.querySelector<HTMLImageElement>('.foto img')!;
    expect(img.getAttribute('alt')).toBe('Foto de perfil de Asier García');
    expect(el.querySelector('.enlace.pequeno')?.textContent).toContain('Quitar la foto');
  });

  it('enseña tus números y tu peso, altura e IMC', async () => {
    await cargar();
    const cifras = [...el.querySelectorAll('.cifra')].map(
      (c) => `${c.querySelector('dt')?.textContent}: ${c.querySelector('dd')?.textContent}`,
    );
    expect(cifras).toEqual([
      'Carreras: 6',
      'Distancia: 12,4 km',
      'Tiempo: 1:10:00',
      'Rutas: 2',
      'Ritmo medio: 5:39 /km',
      'Mejor ritmo: 5:10 /km',
    ]);
    // IMC = 70 / 1,75² = 22,9
    expect(texto('.cuerpo')).toContain('22,9');
  });

  it('enseña las medallas conseguidas primero y el progreso de las demás', async () => {
    await cargar();
    expect(texto('.contador')).toBe('4 de 12');
    const conseguidas = [...el.querySelectorAll('.medalla.conseguida .nombre-logro')].map((n) =>
      n.textContent?.trim(),
    );
    expect(conseguidas).toEqual(['Primera zancada', 'Constancia', 'Primeros 5K', 'Diez mil']);
    const barra = el.querySelector('.medalla:not(.conseguida) [role="progressbar"]')!;
    expect(barra.getAttribute('aria-valuenow')).not.toBeNull();
  });

  it('si aún no hay estadísticas enseña el perfil igual, con ceros', async () => {
    await cargar(perfil, null);
    expect(texto('.cabecera h2')).toBe('Asier García');
    expect(texto('.contador')).toBe('0 de 12');
  });

  it('edita el perfil y lo guarda con PUT /api/perfil', async () => {
    await cargar();
    el.querySelector<HTMLButtonElement>('#titulo-editar')!.click();
    await refrescar();
    const nombre = el.querySelector<HTMLInputElement>('#perfil-nombre')!;
    expect(nombre.value).toBe('Asier García');
    nombre.value = 'Asier';
    nombre.dispatchEvent(new Event('input'));
    const lema = el.querySelector<HTMLInputElement>('#perfil-lema')!;
    lema.value = '  ';
    lema.dispatchEvent(new Event('input'));
    el.querySelector<HTMLButtonElement>('form button[type="submit"]')!.click();

    const peticion = servidor.expectOne({ method: 'PUT', url: `${api}/perfil` });
    expect(peticion.request.body).toEqual({
      nombre: 'Asier',
      username: 'asier_4821',
      pesoKg: 70,
      alturaCm: 175,
      lema: null,
      foto: null,
    });
    peticion.flush({ ...perfil, nombre: 'Asier', lema: null });
    await refrescar();
    expect(texto('.cabecera h2')).toBe('Asier');
    expect(texto('[role="status"]')).toBe('Perfil guardado');
    expect(el.querySelector('form')).toBeNull();
  });

  it('no guarda un nombre de usuario con espacios y lo explica', async () => {
    await cargar();
    el.querySelector<HTMLButtonElement>('#titulo-editar')!.click();
    await refrescar();
    const usuario = el.querySelector<HTMLInputElement>('#perfil-usuario')!;
    usuario.value = 'a b';
    usuario.dispatchEvent(new Event('input'));
    el.querySelector<HTMLButtonElement>('form button[type="submit"]')!.click();
    await refrescar();
    expect(usuario.getAttribute('aria-invalid')).toBe('true');
    expect(texto('.error-campo')).toContain('Entre 3 y 20 letras');
    servidor.expectNone(`${api}/perfil`);
  });

  it('enseña el error del servidor (por ejemplo, usuario cogido)', async () => {
    await cargar();
    el.querySelector<HTMLButtonElement>('#titulo-editar')!.click();
    await refrescar();
    el.querySelector<HTMLButtonElement>('form button[type="submit"]')!.click();
    servidor
      .expectOne({ method: 'PUT', url: `${api}/perfil` })
      .flush(
        { error: 'Ese nombre de usuario ya lo usa otro corredor' },
        { status: 409, statusText: 'Conflict' },
      );
    await refrescar();
    expect(texto('[role="alert"]')).toBe('Ese nombre de usuario ya lo usa otro corredor');
  });

  it('tiene los accesos a Reloj, GPS y Web', async () => {
    await cargar();
    const enlaces = [...el.querySelectorAll('.mas a')].map((a) => a.getAttribute('href'));
    expect(enlaces).toEqual(['/reloj', '/app/gps', '/web']);
  });
});
