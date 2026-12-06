import { describe, expect, it } from 'vitest';
import { cubedWeight } from './lib';

describe('cubedWeight', () => {
  it('divisor 6000', () => {
    const r = cubedWeight({
      length: 60,
      width: 40,
      height: 30,
      realWeight: 5,
      qty: 1,
      factor: { kind: 'divisor', value: 6000 },
    });
    expect(r?.cubed).toBe(12);
    expect(r?.charged).toBe(12);
    expect(r?.basis).toBe('cubado');
    expect(r?.volume).toBeCloseTo(0.072);
  });

  it('rodoviário 300 kg/m³ com várias caixas', () => {
    const r = cubedWeight({
      length: 100,
      width: 100,
      height: 50,
      realWeight: 200,
      qty: 2,
      factor: { kind: 'densidade', value: 300 },
    });
    expect(r?.cubed).toBeCloseTo(300);
    expect(r?.real).toBe(400);
    expect(r?.charged).toBe(400);
    expect(r?.basis).toBe('real');
  });

  it('inválido', () => {
    expect(
      cubedWeight({
        length: 0,
        width: 1,
        height: 1,
        realWeight: 1,
        qty: 1,
        factor: { kind: 'divisor', value: 6000 },
      }),
    ).toBeNull();
  });
});
