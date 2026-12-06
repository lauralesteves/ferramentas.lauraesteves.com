import { describe, expect, it } from 'vitest';
import { computeCr, gradeNeeded } from './lib';

describe('CR', () => {
  it('pondera pela carga horária', () => {
    const r = computeCr([
      { grade: 8, weight: 60 },
      { grade: 6, weight: 30 },
      { grade: 4, weight: 30 },
    ]);
    expect(r.cr).toBeCloseTo((8 * 60 + 6 * 30 + 4 * 30) / 120);
    expect(r.totalWeight).toBe(120);
    expect(r.passed).toBe(2);
    expect(r.failed).toBe(1);
  });

  it('ignora linhas vazias e conta inválidas', () => {
    const r = computeCr([
      { grade: Number.NaN, weight: Number.NaN },
      { grade: 11, weight: 4 },
      { grade: 7, weight: 4 },
    ]);
    expect(r.cr).toBe(7);
    expect(r.invalid).toBe(1);
  });

  it('sem disciplinas não tem CR', () => {
    expect(computeCr([]).cr).toBeNaN();
  });

  it('calcula a nota necessária para a meta', () => {
    const r = computeCr([{ grade: 6, weight: 100 }]);
    expect(gradeNeeded(r, 7, 100)).toBe(8);
  });
});
