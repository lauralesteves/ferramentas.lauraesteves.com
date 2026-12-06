import { describe, expect, it } from 'vitest';
import { calcSourdough, flourFromDough } from './lib';

describe('calcSourdough', () => {
  it('desconta farinha e água do levain a 100%', () => {
    const r = calcSourdough({
      flour: 1000,
      hydration: 75,
      levainPct: 20,
      levainHydration: 100,
      salt: 2,
    });
    expect(r?.levain).toBe(200);
    expect(r?.levainFlour).toBe(100);
    expect(r?.addFlour).toBe(900);
    expect(r?.addWater).toBe(650);
    expect(r?.salt).toBe(20);
    expect(r?.total).toBe(1770);
    expect(r?.warnings).toEqual([]);
  });

  it('levain firme (50%)', () => {
    const r = calcSourdough({
      flour: 500,
      hydration: 70,
      levainPct: 30,
      levainHydration: 50,
      salt: 2,
    });
    expect(r?.levainFlour).toBeCloseTo(100);
    expect(r?.levainWater).toBeCloseTo(50);
    expect(r?.addWater).toBeCloseTo(300);
  });

  it('avisa quando o levain tem água demais', () => {
    const r = calcSourdough({
      flour: 100,
      hydration: 20,
      levainPct: 80,
      levainHydration: 100,
      salt: 2,
    });
    expect(r?.warnings.length).toBeGreaterThan(0);
  });

  it('flourFromDough', () => {
    expect(flourFromDough(1770, 75, 2)).toBeCloseTo(1000);
  });
});
