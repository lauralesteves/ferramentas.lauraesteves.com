import { describe, expect, it } from 'vitest';
import { chlorineGrams, fillMinutes, volumeM3 } from './lib';

describe('volume de piscina', () => {
  it('retangular com rasa/funda', () => {
    expect(
      volumeM3({
        shape: 'retangular',
        length: 8,
        width: 4,
        shallow: 1,
        deep: 2,
      }),
    ).toBeCloseTo(48);
  });

  it('redonda usa o diâmetro', () => {
    expect(
      volumeM3({ shape: 'redonda', length: 4, width: 0, shallow: 1, deep: 1 }),
    ).toBeCloseTo(Math.PI * 4);
  });

  it('oval é uma elipse', () => {
    expect(
      volumeM3({ shape: 'oval', length: 6, width: 4, shallow: 1.2, deep: 1.2 }),
    ).toBeCloseTo(Math.PI * 3 * 2 * 1.2);
  });

  it('inválido vira NaN', () => {
    expect(
      volumeM3({
        shape: 'retangular',
        length: 8,
        width: 0,
        shallow: 1,
        deep: 1,
      }),
    ).toBeNaN();
  });

  it('tempo de enchimento e cloro', () => {
    expect(fillMinutes(48_000, 20)).toBe(2400);
    expect(chlorineGrams(48_000, 1, 65)).toBeCloseTo(73.85, 1);
  });
});
