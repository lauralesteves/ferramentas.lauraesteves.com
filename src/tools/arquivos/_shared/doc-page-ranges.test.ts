import { describe, expect, it } from 'vitest';
import { describePages, flattenRanges, parseRanges } from './doc-page-ranges';

describe('parseRanges', () => {
  it('lê páginas soltas e intervalos', () => {
    expect(parseRanges('1-3, 5, 8-10', 10)).toEqual({
      ok: true,
      ranges: [[1, 2, 3], [5], [8, 9, 10]],
    });
  });

  it('aceita intervalo aberto e "a"', () => {
    expect(parseRanges('8-', 10)).toEqual({ ok: true, ranges: [[8, 9, 10]] });
    expect(parseRanges('2 a 4', 10)).toEqual({ ok: true, ranges: [[2, 3, 4]] });
    expect(parseRanges('-2', 10)).toEqual({ ok: true, ranges: [[1, 2]] });
  });

  it('inverte intervalos decrescentes', () => {
    expect(parseRanges('3-1', 5)).toEqual({ ok: true, ranges: [[3, 2, 1]] });
  });

  it('rejeita páginas fora do documento e texto inválido', () => {
    const fora = parseRanges('1-12', 10);
    expect(fora.ok).toBe(false);
    expect(parseRanges('abc', 10).ok).toBe(false);
    expect(parseRanges('', 10).ok).toBe(false);
    expect(parseRanges('0', 10).ok).toBe(false);
  });
});

describe('flattenRanges e describePages', () => {
  it('remove repetidas mantendo a ordem', () => {
    expect(flattenRanges([[1, 2], [2, 3], [1]])).toEqual([1, 2, 3]);
  });

  it('resume sequências', () => {
    expect(describePages([1, 2, 3, 5, 7, 8])).toBe('1-3, 5, 7-8');
    expect(describePages([])).toBe('');
  });
});
