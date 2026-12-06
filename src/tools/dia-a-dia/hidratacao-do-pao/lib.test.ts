import { describe, expect, it } from 'vitest';
import { fromPercents, fromWeights } from './lib';

describe('fromWeights', () => {
  it('calcula hidratação simples', () => {
    const r = fromWeights([
      { name: 'Farinha', kind: 'farinha', value: 1000 },
      { name: 'Água', kind: 'agua', value: 700 },
      { name: 'Sal', kind: 'sal', value: 20 },
    ]);
    expect(r?.hydration).toBeCloseTo(70);
    expect(r?.percents).toEqual([100, 70, 2]);
    expect(r?.total).toBe(1720);
  });

  it('considera farinha e água do levain e do leite', () => {
    const r = fromWeights([
      { name: 'Farinha', kind: 'farinha', value: 900 },
      { name: 'Levain', kind: 'levain', value: 200 },
      { name: 'Leite', kind: 'leite', value: 100 },
      { name: 'Água', kind: 'agua', value: 513 },
    ]);
    expect(r?.flour).toBe(1000);
    expect(r?.water).toBeCloseTo(100 + 87 + 513);
    expect(r?.hydration).toBeCloseTo(70);
  });

  it('sem farinha não calcula', () => {
    expect(fromWeights([{ name: 'Água', kind: 'agua', value: 10 }])).toBeNull();
  });
});

describe('fromPercents', () => {
  it('distribui o peso total', () => {
    const r = fromPercents(
      [
        { name: 'Farinha', kind: 'farinha', value: 100 },
        { name: 'Água', kind: 'agua', value: 70 },
        { name: 'Sal', kind: 'sal', value: 2 },
        { name: 'Fermento', kind: 'fermento', value: 1 },
      ],
      1730,
    );
    expect(r?.weights[0]).toBeCloseTo(1000);
    expect(r?.weights[1]).toBeCloseTo(700);
    expect(r?.hydration).toBeCloseTo(70);
    expect(r?.totalPercent).toBe(173);
  });

  it('inválido sem farinha ou sem total', () => {
    expect(
      fromPercents([{ name: 'Água', kind: 'agua', value: 70 }], 100),
    ).toBeNull();
    expect(
      fromPercents([{ name: 'F', kind: 'farinha', value: 100 }], 0),
    ).toBeNull();
  });
});
