import { describe, expect, it } from 'vitest';
import { dilute } from './lib';

describe('dilute', () => {
  it('negroni mexido', () => {
    const r = dilute(
      [
        { name: 'Gin', ml: 30, abv: 40 },
        { name: 'Campari', ml: 30, abv: 25 },
        { name: 'Vermute', ml: 30, abv: 15 },
      ],
      25,
    );
    expect(r?.volume).toBe(90);
    expect(r?.alcohol).toBeCloseTo(24);
    expect(r?.abvBefore).toBeCloseTo(26.667, 2);
    expect(r?.water).toBeCloseTo(22.5);
    expect(r?.finalVolume).toBeCloseTo(112.5);
    expect(r?.abvFinal).toBeCloseTo(21.333, 2);
  });

  it('ignora linhas vazias e limita ABV', () => {
    const r = dilute(
      [
        { name: 'Suco', ml: 100, abv: 0 },
        { name: '', ml: Number.NaN, abv: 40 },
        { name: 'Estranho', ml: 0, abv: 200 },
      ],
      0,
    );
    expect(r?.abvFinal).toBe(0);
  });

  it('sem volume', () => {
    expect(dilute([], 20)).toBeNull();
  });
});
