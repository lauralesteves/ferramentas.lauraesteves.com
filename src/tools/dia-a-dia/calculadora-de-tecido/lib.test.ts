import { describe, expect, it } from 'vitest';
import { layoutFabric, roundMeters } from './lib';

describe('roundMeters', () => {
  it('arredonda para cima em 0,10 m', () => {
    expect(roundMeters(121)).toBe(1.3);
    expect(roundMeters(120)).toBe(1.2);
    expect(roundMeters(0.5)).toBe(0.1);
  });
});

describe('layoutFabric', () => {
  it('duas peças lado a lado na mesma fileira', () => {
    const r = layoutFabric({
      pieces: [{ name: 'Frente', width: 60, length: 80, qty: 2 }],
      fabricWidth: 140,
      seam: 1,
      allowRotate: false,
      waste: 0,
    });
    expect(r?.shelves.length).toBe(1);
    expect(r?.layoutLength).toBe(82);
    expect(r?.meters).toBe(0.9);
  });

  it('quebra fileira quando não cabe na largura', () => {
    const r = layoutFabric({
      pieces: [{ name: 'Painel', width: 100, length: 50, qty: 3 }],
      fabricWidth: 150,
      seam: 0,
      allowRotate: false,
      waste: 10,
    });
    expect(r?.layoutLength).toBe(150);
    expect(r?.withWaste).toBeCloseTo(165);
    expect(r?.meters).toBe(1.7);
  });

  it('girar a peça economiza tecido', () => {
    const base = {
      pieces: [{ name: 'Faixa', width: 20, length: 140, qty: 3 }],
      fabricWidth: 150,
      seam: 0,
      waste: 0,
    };
    const fixed = layoutFabric({ ...base, allowRotate: false });
    const rot = layoutFabric({ ...base, allowRotate: true });
    expect(fixed?.layoutLength).toBe(140);
    expect(rot?.layoutLength).toBe(60);
  });

  it('peças pequenas aproveitam a sobra de fileiras altas', () => {
    const r = layoutFabric({
      pieces: [
        { name: 'Grande', width: 100, length: 80, qty: 1 },
        { name: 'Bolso', width: 20, length: 20, qty: 2 },
      ],
      fabricWidth: 140,
      seam: 0,
      allowRotate: false,
      waste: 0,
    });
    expect(r?.shelves.length).toBe(1);
    expect(r?.layoutLength).toBe(80);
  });

  it('marca peça mais larga que o tecido', () => {
    const r = layoutFabric({
      pieces: [{ name: 'Toalha', width: 200, length: 300, qty: 1 }],
      fabricWidth: 140,
      seam: 1,
      allowRotate: true,
      waste: 0,
    });
    expect(r?.tooWide).toEqual([0]);
    expect(r?.placed.length).toBe(0);
  });
});
