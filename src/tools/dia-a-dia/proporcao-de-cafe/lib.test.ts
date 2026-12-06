import { describe, expect, it } from 'vitest';
import { METHODS, recipe } from './lib';

const by = (id: string) => {
  const m = METHODS.find((x) => x.id === id);
  if (!m) throw new Error(id);
  return m;
};

describe('proporção de café', () => {
  it('coado 1:16 a partir do café', () => {
    const r = recipe(by('coado'), 16, 'cafe', 20);
    expect(r?.waterMl).toBe(320);
    expect(r?.beverageMl).toBe(280);
  });

  it('a partir da água', () => {
    expect(recipe(by('prensa'), 15, 'agua', 450)?.coffeeG).toBe(30);
  });

  it('espresso usa a bebida como saída', () => {
    const r = recipe(by('espresso'), 2, 'cafe', 18);
    expect(r?.waterMl).toBe(36);
    expect(r?.beverageMl).toBe(36);
  });

  it('padrões dentro da faixa', () => {
    for (const m of METHODS) {
      expect(m.default).toBeGreaterThanOrEqual(m.min);
      expect(m.default).toBeLessThanOrEqual(m.max);
    }
  });

  it('entrada inválida', () => {
    expect(recipe(by('coado'), 16, 'cafe', 0)).toBeNull();
  });
});
