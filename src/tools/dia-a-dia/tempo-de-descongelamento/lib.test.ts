import { describe, expect, it } from 'vitest';
import { FOODS, thawMinutes, waterChanges } from './lib';

const peru = FOODS[0];

describe('descongelamento', () => {
  it('peru de 5 kg na geladeira: 48 a 60 h', () => {
    const r = thawMinutes(peru, 'geladeira', 5);
    expect(r?.[0]).toBeCloseTo(48 * 60);
    expect(r?.[1]).toBeCloseTo(60 * 60);
  });

  it('peru de 5 kg na água fria: 5 h a 5 h 33 min', () => {
    const r = thawMinutes(peru, 'agua', 5);
    expect(r?.[0]).toBeCloseTo(300);
    expect(r?.[1]).toBeCloseTo(333.3, 0);
  });

  it('respeita o mínimo do alimento', () => {
    const bife = FOODS.find((f) => f.id === 'porcoes');
    if (!bife) throw new Error();
    expect(thawMinutes(bife, 'geladeira', 0.3)).toEqual([480, 480]);
  });

  it('peso inválido', () => {
    expect(thawMinutes(peru, 'agua', 0)).toBeNull();
  });

  it('conta as trocas de água', () => {
    expect(waterChanges(300)).toBe(9);
  });
});
