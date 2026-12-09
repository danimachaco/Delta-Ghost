import { TestBed } from '@angular/core/testing';
import { Voz, cuantosSegundos, segundosParaDecir } from './voz';

describe('Voz (PS-90)', () => {
  const hablar = { speak: vi.fn(), cancel: vi.fn() };

  /** Crea el servicio con un navegador que sabe hablar */
  function crear(): Voz {
    Object.defineProperty(window, 'speechSynthesis', { value: hablar, configurable: true });
    (window as unknown as { SpeechSynthesisUtterance: unknown }).SpeechSynthesisUtterance = class {
      lang = '';
      rate = 1;
      constructor(readonly text: string) {}
    };
    TestBed.resetTestingModule();
    return TestBed.inject(Voz);
  }

  beforeEach(() => {
    hablar.speak.mockClear();
    hablar.cancel.mockClear();
    localStorage.removeItem('ruta-fantasma.voz');
  });

  afterEach(() => {
    delete (window as unknown as Record<string, unknown>)['speechSynthesis'];
  });

  it('dice el texto en español, cortando el aviso anterior', () => {
    const voz = crear();
    expect(voz.disponible).toBe(true);
    voz.decir('Sector 1');
    expect(hablar.cancel).toHaveBeenCalled();
    const frase = hablar.speak.mock.calls[0][0] as { text: string; lang: string };
    expect(frase.text).toBe('Sector 1');
    expect(frase.lang).toBe('es-ES');
  });

  it('se puede apagar y lo recuerda en la siguiente visita', () => {
    const voz = crear();
    expect(voz.activa()).toBe(true);
    voz.cambiar(false);
    voz.decir('Sector 1');
    expect(hablar.speak).not.toHaveBeenCalled();
    expect(crear().activa()).toBe(false);
  });

  it('sin síntesis de voz en el navegador no hace nada', () => {
    TestBed.resetTestingModule();
    const voz = TestBed.inject(Voz);
    expect(voz.disponible).toBe(false);
    expect(() => voz.decir('Sector 1')).not.toThrow();
  });

  it('dice los segundos como se dicen en español', () => {
    expect(segundosParaDecir(3.24)).toBe('3,2');
    expect(segundosParaDecir(-12)).toBe('12');
    expect(cuantosSegundos(1)).toBe('1 segundo');
    expect(cuantosSegundos(2.5)).toBe('2,5 segundos');
  });
});
