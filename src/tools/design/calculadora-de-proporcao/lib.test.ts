import { describe, expect, it } from 'vitest';
import {
  closestPreset,
  commonSizes,
  gcd,
  heightFor,
  simplify,
  widthFor,
} from './lib';

describe('gcd e simplify', () => {
  it('calcula o MDC', () => {
    expect(gcd(1920, 1080)).toBe(120);
    expect(gcd(7, 3)).toBe(1);
  });
  it('simplifica resoluções', () => {
    expect(simplify(1920, 1080)).toEqual([16, 9]);
    expect(simplify(1080, 1350)).toEqual([4, 5]);
    expect(simplify(2560, 1080)).toEqual([64, 27]);
  });
  it('aceita decimais', () => {
    expect(simplify(1.85, 1)).toEqual([37, 20]);
    expect(simplify(2.39, 1)).toEqual([239, 100]);
  });
  it('rejeita zero ou negativo', () => {
    expect(simplify(0, 10)).toBeNull();
    expect(simplify(10, -1)).toBeNull();
    expect(simplify(Number.NaN, 1)).toBeNull();
  });
});

it('calcula o lado que falta', () => {
  expect(heightFor(1280, 16, 9)).toBe(720);
  expect(widthFor(1080, 9, 16)).toBe(607.5);
});

describe('closestPreset', () => {
  it('reconhece proporções exatas e aproximadas', () => {
    expect(closestPreset(1920, 1080)).toEqual({ label: '16:9', exact: true });
    expect(closestPreset(1366, 768)).toEqual({ label: '16:9', exact: false });
    expect(closestPreset(1000, 100)).toBeNull();
  });
});

it('commonSizes usa a altura como base no paisagem', () => {
  expect(commonSizes(16, 9)[2]).toEqual({ w: 1920, h: 1080 });
  expect(commonSizes(9, 16)[2]).toEqual({ w: 1080, h: 1920 });
});
