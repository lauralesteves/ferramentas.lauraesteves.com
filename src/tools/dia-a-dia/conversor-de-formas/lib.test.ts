import { describe, expect, it } from 'vitest';
import { friendly, panArea, parseLine, scaleRecipe } from './lib';

describe('panArea', () => {
  it('redonda, quadrada, retangular e furo', () => {
    expect(panArea({ shape: 'redonda', a: 20, b: 0, hole: 0 })).toBeCloseTo(
      314.159,
      2,
    );
    expect(panArea({ shape: 'quadrada', a: 20, b: 0, hole: 0 })).toBe(400);
    expect(panArea({ shape: 'retangular', a: 20, b: 30, hole: 0 })).toBe(600);
    expect(panArea({ shape: 'redonda', a: 20, b: 0, hole: 10 })).toBeCloseTo(
      235.62,
      2,
    );
    expect(panArea({ shape: 'retangular', a: 20, b: 0, hole: 0 })).toBeNaN();
  });

  it('redonda 24 → 20 cm tem fator ~0,69', () => {
    const f =
      panArea({ shape: 'redonda', a: 20, b: 0, hole: 0 }) /
      panArea({ shape: 'redonda', a: 24, b: 0, hole: 0 });
    expect(f).toBeCloseTo(0.694, 3);
  });
});

describe('parseLine', () => {
  it('lê números e frações', () => {
    expect(parseLine('200 g farinha').value).toBe(200);
    expect(parseLine('1,5 kg açúcar').value).toBe(1.5);
    expect(parseLine('1/2 colher').value).toBe(0.5);
    expect(parseLine('1 1/2 ovo').value).toBe(1.5);
    expect(parseLine('½ xícara').value).toBe(0.5);
    expect(parseLine('- 3 ovos').value).toBe(3);
    expect(parseLine('sal a gosto').value).toBeNull();
  });
});

describe('scaleRecipe', () => {
  it('escala e mantém o resto da linha', () => {
    expect(scaleRecipe('200 g farinha\n3 ovos\nsal a gosto', 1.5)).toBe(
      '300 g farinha\n4,5 ovos\nsal a gosto',
    );
  });

  it('friendly', () => {
    expect(friendly(243)).toBe('245');
    expect(friendly(12.4)).toBe('12');
    expect(friendly(2.1)).toBe('2');
    expect(friendly(0.333)).toBe('0,33');
  });
});
