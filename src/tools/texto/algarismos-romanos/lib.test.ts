import { describe, expect, it } from 'vitest';
import { convert, fromRoman, toRoman } from './lib';

describe('toRoman', () => {
  it.each([
    [1, 'I'],
    [4, 'IV'],
    [9, 'IX'],
    [14, 'XIV'],
    [40, 'XL'],
    [90, 'XC'],
    [400, 'CD'],
    [1994, 'MCMXCIV'],
    [2026, 'MMXXVI'],
    [3999, 'MMMCMXCIX'],
  ])('%i → %s', (n, roman) => {
    expect(toRoman(n)).toBe(roman);
    expect(fromRoman(roman)).toEqual({ ok: true, value: n });
  });

  it('usa vínculo acima de 3.999', () => {
    expect(toRoman(4000)).toBe('I̅V̅');
    expect(toRoman(5001)).toBe('V̅I');
  });

  it('rejeita fora do intervalo', () => {
    expect(() => toRoman(0)).toThrow();
    expect(() => toRoman(1.5)).toThrow();
  });

  it('ida e volta de 1 a 3999', () => {
    for (let n = 1; n <= 3999; n += 1) {
      const r = fromRoman(toRoman(n));
      expect(r.ok && r.value).toBe(n);
    }
  });
});

describe('fromRoman', () => {
  it('aceita minúsculas', () => {
    expect(fromRoman('xiv')).toEqual({ ok: true, value: 14 });
  });

  it('sugere a forma correta', () => {
    const r = fromRoman('IIII');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.suggestion).toEqual({ value: 4, roman: 'IV' });
    expect(fromRoman('VX').ok).toBe(false);
    expect(fromRoman('MMMM').ok).toBe(false);
  });

  it('rejeita letras inválidas', () => {
    expect(fromRoman('ABC').ok).toBe(false);
  });
});

describe('convert', () => {
  it('detecta direção', () => {
    expect(convert('1994')).toMatchObject({
      direction: 'toRoman',
      roman: 'MCMXCIV',
    });
    expect(convert('mcmxciv')).toMatchObject({
      direction: 'fromRoman',
      value: 1994,
    });
    expect(convert('1.000')).toMatchObject({
      direction: 'toRoman',
      roman: 'M',
    });
    expect(convert('0')).toMatchObject({ direction: 'error' });
    expect(convert(' ')).toEqual({ direction: 'empty' });
  });
});
