import { TestBed } from '@angular/core/testing';
import { ENTRENAMIENTOS_BASE, Entrenamientos } from './entrenamientos';

describe('Entrenamientos (PS-102)', () => {
  beforeEach(() => localStorage.removeItem('ruta-fantasma.entrenamientos'));
  afterEach(() => localStorage.removeItem('ruta-fantasma.entrenamientos'));

  it('trae entrenamientos para principiantes, como el de los primeros 3 km', () => {
    const servicio = TestBed.inject(Entrenamientos);
    const primeros = servicio.obtener('primeros-3k')!;
    expect(primeros.nivel).toBe('principiante');
    expect(primeros.tramos.map((t) => t.metros)).toEqual([2000, 1000]);
    // El último km se corre más rápido que los dos primeros
    expect(primeros.tramos[1].ritmoSegundosKm).toBeLessThan(primeros.tramos[0].ritmoSegundosKm);
    expect(ENTRENAMIENTOS_BASE.every((e) => e.tramos.length > 0)).toBe(true);
  });

  it('guarda tus entrenamientos en el dispositivo y los recupera', () => {
    const id = TestBed.inject(Entrenamientos).guardar({
      nombre: 'Domingo',
      descripcion: '3 km',
      tramos: [{ metros: 3000, ritmoSegundosKm: 400, nombre: 'Tramo 1' }],
    });
    TestBed.resetTestingModule();
    const otro = TestBed.inject(Entrenamientos);
    expect(otro.obtener(id)?.nombre).toBe('Domingo');
    expect(otro.obtener(id)?.nivel).toBe('propio');
    otro.borrar(id);
    expect(otro.obtener(id)).toBeNull();
  });

  it('si lo guardado está roto, empieza sin entrenamientos propios', () => {
    localStorage.setItem('ruta-fantasma.entrenamientos', '{roto');
    expect(TestBed.inject(Entrenamientos).propios()).toEqual([]);
  });
});
