import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { WebInicio } from './web-inicio';

describe('WebInicio (PS-103)', () => {
  let fixture: ComponentFixture<WebInicio>;
  let el: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WebInicio],
      providers: [provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(WebInicio);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('tiene el título y un eslogan motivador debajo', () => {
    expect(el.querySelector('h1')?.textContent).toBe('Ruta Fantasma');
    expect(el.querySelector('.eslogan')?.textContent).toContain('Tu rival más duro eres tú.');
  });

  it('explica cómo funciona en tres pasos', () => {
    expect(el.querySelectorAll('.paso').length).toBe(3);
  });

  it('explica los tres colores de los sectores y enseña fotos del reloj con texto alternativo', () => {
    expect(el.querySelectorAll('.colores li').length).toBe(3);
    const fotos = [...el.querySelectorAll('.fotos img')];
    expect(fotos.length).toBe(2);
    expect(fotos.every((f) => (f.getAttribute('alt') ?? '').length > 10)).toBe(true);
  });

  it('incluye la carrera simulada y todas las funciones de la app', () => {
    expect(el.querySelector('app-simulacion-carrera')).not.toBeNull();
    expect(el.querySelectorAll('.funcion').length).toBe(10);
  });

  it('lleva a crear cuenta y a abrir la app', () => {
    const enlaces = [...el.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(enlaces).toContain('/app/registro');
    expect(enlaces).toContain('/app');
  });
});
