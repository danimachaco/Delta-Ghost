import { TestBed } from '@angular/core/testing';
import { MapaVivo } from './mapa-vivo';

describe('MapaVivo (PS-96)', () => {
  async function crear(entradas: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(MapaVivo);
    for (const [nombre, valor] of Object.entries(entradas)) {
      fixture.componentRef.setInput(nombre, valor);
    }
    await fixture.whenStable();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('es una región con su descripción para los lectores de pantalla', async () => {
    const { el } = await crear({ descripcion: 'Mapa con tu ruta' });
    expect(el.querySelector('[role="region"]')?.getAttribute('aria-label')).toBe(
      'Mapa con tu ruta',
    );
  });

  it('enseña tu posición con el corredor y dibuja el recorrido con la bandera de salida', async () => {
    const { el } = await crear({
      posicion: { latitud: 40.4, longitud: -3.7 },
      precision: 8,
      recorrido: [
        { latitud: 40.399, longitud: -3.7 },
        { latitud: 40.4, longitud: -3.7 },
      ],
    });
    expect(el.querySelector('.marcador-corredor')?.textContent).toContain('🏃');
    expect(el.querySelector('.marcador-salida')?.textContent).toBe('🏁');
    expect(el.querySelectorAll('path.leaflet-interactive').length).toBeGreaterThan(0);
  });

  it('si no te sigue, ofrece el botón Centrar', async () => {
    const { el } = await crear({ posicion: { latitud: 40.4, longitud: -3.7 }, seguir: false });
    expect(el.querySelector('.centrar')?.textContent).toContain('Centrar');
    el.querySelector<HTMLButtonElement>('.centrar')!.click();
  });
});
