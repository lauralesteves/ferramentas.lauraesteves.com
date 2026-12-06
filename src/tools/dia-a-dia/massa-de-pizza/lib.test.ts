import { describe, expect, it } from 'vitest';
import { calcPizza, PRESETS } from './lib';

describe('calcPizza', () => {
  it('soma dos ingredientes bate com o peso total', () => {
    const r = calcPizza({
      pizzas: 4,
      ballWeight: 250,
      hydration: 65,
      salt: 3,
      yeast: 2,
      yeastType: 'fresco',
      oil: 0,
      sugar: 0,
      waste: 0,
    });
    expect(r).not.toBeNull();
    if (!r) return;
    expect(r.total).toBe(1000);
    expect(r.flour).toBeCloseTo(1000 / 1.7);
    expect(r.water + r.flour + r.salt + r.yeast).toBeCloseTo(1000);
    expect(r.yeastOther).toBeCloseTo(r.yeast / 3);
  });

  it('aplica sobra e converte seco em fresco', () => {
    const r = calcPizza({ ...PRESETS.pan, pizzas: 1, waste: 10 });
    expect(r?.total).toBeCloseTo(495);
    expect(r?.yeastOther).toBeCloseTo((r?.yeast ?? 0) * 3);
  });

  it('rejeita entradas inválidas', () => {
    expect(
      calcPizza({ ...PRESETS.napolitana, pizzas: 0, waste: 0 }),
    ).toBeNull();
    expect(
      calcPizza({ ...PRESETS.napolitana, pizzas: 2, waste: -1 }),
    ).toBeNull();
  });
});
