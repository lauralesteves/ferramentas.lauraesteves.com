import { describe, expect, it } from 'vitest';
import { ceilTo, num, round } from './b-num';

describe('b-num', () => {
  it('num aceita vírgula e usa fallback', () => {
    expect(num('1,5')).toBe(1.5);
    expect(num('', 7)).toBe(7);
    expect(num('abc', 3)).toBe(3);
  });

  it('ceilTo arredonda para cima sem erro de ponto flutuante', () => {
    expect(ceilTo(1.21, 0.1)).toBeCloseTo(1.3);
    expect(ceilTo(0.1 + 0.2, 0.1)).toBeCloseTo(0.3);
    expect(ceilTo(2, 0.1)).toBeCloseTo(2);
  });

  it('round', () => {
    expect(round(1.256, 2)).toBe(1.26);
    expect(round(1.5)).toBe(2);
  });
});
