import { describe, expect, it } from 'vitest';
import { flip, stats } from './lib';

describe('cara ou coroa', () => {
  it('gera n moedas', () => {
    let i = 0;
    const r = flip(4, () => i++ % 2);
    expect(r).toEqual(['cara', 'coroa', 'cara', 'coroa']);
  });

  it('calcula placar e sequências', () => {
    const s = stats(['cara', 'cara', 'coroa', 'coroa', 'coroa', 'cara']);
    expect(s.cara).toBe(3);
    expect(s.coroa).toBe(3);
    expect(s.longest).toEqual({ side: 'coroa', length: 3 });
    expect(s.current).toEqual({ side: 'cara', length: 1 });
  });

  it('lista vazia', () => {
    expect(stats([]).longest.length).toBe(0);
  });
});
