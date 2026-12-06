import { describe, expect, it } from 'vitest';
import { formatTerms, parseNotation, range, roll } from './lib';

const fixed =
  (...values: number[]) =>
  () => {
    const v = values.shift();
    if (v === undefined) throw new Error('acabou');
    return v - 1;
  };

describe('parseNotation', () => {
  it('lê notações comuns', () => {
    const r = parseNotation('2d6+3');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.terms).toEqual([
      { kind: 'dice', sign: 1, count: 2, sides: 6 },
      { kind: 'const', sign: 1, value: 3 },
    ]);
    expect(formatTerms(r.terms)).toBe('2d6 + 3');
  });

  it('aceita d20, d%, maiúsculas, espaços e kh', () => {
    expect(parseNotation('D20').ok).toBe(true);
    const pct = parseNotation('d%');
    expect(pct.ok && pct.terms[0]).toMatchObject({ sides: 100 });
    const k = parseNotation(' 4d6 kh3 - 1 ');
    expect(k.ok && k.terms[0]).toMatchObject({ keep: { mode: 'h', n: 3 } });
  });

  it('rejeita entradas inválidas', () => {
    expect(parseNotation('').ok).toBe(false);
    expect(parseNotation('2x6').ok).toBe(false);
    expect(parseNotation('101d6').ok).toBe(false);
    expect(parseNotation('1d1').ok).toBe(false);
    expect(parseNotation('2d6k3').ok).toBe(false);
    expect(parseNotation('2d6++1').ok).toBe(false);
  });
});

describe('roll', () => {
  it('soma dados e modificadores', () => {
    const p = parseNotation('2d6+3');
    if (!p.ok) throw new Error();
    const r = roll(p.terms, fixed(4, 5));
    expect(r.total).toBe(12);
    expect(r.terms[0].rolls).toEqual([4, 5]);
  });

  it('descarta o menor em 4d6kh3', () => {
    const p = parseNotation('4d6kh3');
    if (!p.ok) throw new Error();
    const r = roll(p.terms, fixed(3, 1, 6, 4));
    expect(r.terms[0].dropped).toEqual([1]);
    expect(r.total).toBe(13);
  });

  it('subtrai dados negativos', () => {
    const p = parseNotation('1d20-1d4');
    if (!p.ok) throw new Error();
    expect(roll(p.terms, fixed(10, 3)).total).toBe(7);
    expect(range(p.terms)).toEqual({ min: -3, max: 19 });
  });
});

describe('sinal unicode', () => {
  it('aceita o sinal de menos tipográfico', () => {
    expect(parseNotation('1d20−1').ok).toBe(true);
  });
});
