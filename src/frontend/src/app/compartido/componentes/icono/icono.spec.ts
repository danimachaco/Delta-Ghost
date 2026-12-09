import { TestBed } from '@angular/core/testing';
import { Icono, NOMBRES_ICONOS } from './icono';

describe('Icono (PS-92)', () => {
  it('cada icono dibuja al menos un trazo y es decorativo para los lectores de pantalla', async () => {
    for (const nombre of NOMBRES_ICONOS) {
      const fixture = TestBed.createComponent(Icono);
      fixture.componentRef.setInput('nombre', nombre);
      await fixture.whenStable();
      const svg = (fixture.nativeElement as HTMLElement).querySelector('svg')!;
      expect(svg.getAttribute('aria-hidden')).toBe('true');
      expect(svg.querySelectorAll('path').length, nombre).toBeGreaterThan(0);
    }
  });

  it('los trazos rellenos usan el color del texto', async () => {
    const fixture = TestBed.createComponent(Icono);
    fixture.componentRef.setInput('nombre', 'play');
    await fixture.whenStable();
    const path = (fixture.nativeElement as HTMLElement).querySelector('path')!;
    expect(path.getAttribute('fill')).toBe('currentColor');
  });
});
