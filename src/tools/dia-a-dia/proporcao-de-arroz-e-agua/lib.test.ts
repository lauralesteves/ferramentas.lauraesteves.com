import { describe, expect, it } from 'vitest';
import { computeRice, RICE_TYPES } from './lib';

const type = (id: string) => {
  const t = RICE_TYPES.find((x) => x.id === id);
  if (!t) throw new Error(id);
  return t;
};

describe('arroz e água', () => {
  it('1 xícara de branco pede 2 xícaras de água', () => {
    const r = computeRice(type('branco'), 1, 'xicaras');
    expect(r?.waterMl).toBe(480);
    expect(r?.grams).toBe(185);
  });

  it('converte gramas em xícaras', () => {
    const r = computeRice(type('integral'), 380, 'g');
    expect(r?.cups).toBeCloseTo(2);
    expect(r?.waterMl).toBeCloseTo(2 * 240 * 3);
  });

  it('tempo total inclui descanso', () => {
    expect(computeRice(type('japones'), 1, 'xicaras')?.totalMinMax).toEqual([
      22, 25,
    ]);
  });

  it('quantidade inválida', () => {
    expect(computeRice(type('branco'), 0, 'g')).toBeNull();
  });
});
