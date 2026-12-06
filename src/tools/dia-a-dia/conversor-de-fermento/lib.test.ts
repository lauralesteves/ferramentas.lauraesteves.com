import { describe, expect, it } from 'vitest';
import { convertYeast, levainAdjust } from './lib';

describe('convertYeast', () => {
  it('fresco para secos', () => {
    const r = convertYeast(30, 'fresco');
    expect(r?.instantaneo).toBeCloseTo(10);
    expect(r?.ativo).toBeCloseTo(12);
    expect(r?.natural).toBeCloseTo(200);
  });

  it('instantâneo para os outros', () => {
    const r = convertYeast(10, 'instantaneo');
    expect(r?.fresco).toBeCloseTo(30);
    expect(r?.ativo).toBeCloseTo(12);
    expect(r?.natural).toBeCloseTo(200);
  });

  it('ida e volta', () => {
    const r = convertYeast(150, 'natural');
    expect(r?.natural).toBeCloseTo(150);
    expect(convertYeast(r?.ativo ?? 0, 'ativo')?.natural).toBeCloseTo(150);
  });

  it('inválido', () => {
    expect(convertYeast(0, 'fresco')).toBeNull();
    expect(convertYeast(Number.NaN, 'fresco')).toBeNull();
  });

  it('levainAdjust', () => {
    expect(levainAdjust(200)).toEqual({ flour: 100, water: 100 });
  });
});
