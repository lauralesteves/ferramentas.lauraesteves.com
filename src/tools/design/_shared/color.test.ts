import { describe, expect, it } from 'vitest';
import {
  contrastRatio,
  formatHsl,
  formatOklch,
  hexToRgb,
  hslToRgb,
  normalizeHex,
  oklchToRgb,
  parseColor,
  readableOn,
  rgbToHex,
  rgbToHsl,
  rgbToOklch,
  rotateHue,
  wcag,
} from './color';

describe('normalizeHex', () => {
  it('expande formas curtas e ignora alfa', () => {
    expect(normalizeHex('#ABC')).toBe('#aabbcc');
    expect(normalizeHex('abcd')).toBe('#aabbcc');
    expect(normalizeHex('00f0f9ff')).toBe('#00f0f9');
  });
  it('rejeita lixo', () => {
    expect(normalizeHex('#ggg')).toBeNull();
    expect(normalizeHex('12345')).toBeNull();
  });
});

describe('conversões', () => {
  it('hex ↔ rgb', () => {
    expect(hexToRgb('#ff8000')).toEqual({ r: 255, g: 128, b: 0 });
    expect(rgbToHex({ r: 255, g: 128, b: 0 })).toBe('#ff8000');
  });
  it('rgb ↔ hsl', () => {
    const hsl = rgbToHsl({ r: 255, g: 0, b: 0 });
    expect(formatHsl(hsl)).toBe('hsl(0, 100%, 50%)');
    expect(hslToRgb({ h: 120, s: 100, l: 25 })).toEqual({ r: 0, g: 128, b: 0 });
    expect(rgbToHsl({ r: 128, g: 128, b: 128 }).s).toBe(0);
  });
  it('rgb ↔ oklch ida e volta', () => {
    const rgb = { r: 169, g: 85, b: 255 };
    expect(oklchToRgb(rgbToOklch(rgb))).toEqual(rgb);
    expect(formatOklch(rgbToOklch({ r: 255, g: 255, b: 255 }))).toBe(
      'oklch(100% 0 0)',
    );
  });
});

describe('contraste WCAG', () => {
  it('preto contra branco é 21:1', () => {
    expect(
      contrastRatio({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 }),
    ).toBeCloseTo(21);
  });
  it('#777 contra branco fica perto de 4,48', () => {
    const r = wcag({ r: 119, g: 119, b: 119 }, { r: 255, g: 255, b: 255 });
    expect(r.ratio).toBeCloseTo(4.48, 2);
    expect(r.aaNormal).toBe(false);
    expect(r.aaLarge).toBe(true);
  });
  it('escolhe texto legível', () => {
    expect(readableOn({ r: 255, g: 255, b: 0 })).toBe('#000000');
    expect(readableOn({ r: 20, g: 20, b: 80 })).toBe('#ffffff');
  });
});

describe('parseColor', () => {
  it('aceita vários formatos', () => {
    expect(parseColor('#fff')).toEqual({ r: 255, g: 255, b: 255 });
    expect(parseColor('rgb(10, 20, 30)')).toEqual({ r: 10, g: 20, b: 30 });
    expect(parseColor('rgb(10 20 30 / 50%)')).toEqual({ r: 10, g: 20, b: 30 });
    expect(parseColor('10, 20, 30')).toEqual({ r: 10, g: 20, b: 30 });
    expect(parseColor('hsl(0, 100%, 50%)')).toEqual({ r: 255, g: 0, b: 0 });
    expect(parseColor('oklch(100% 0 0)')).toEqual({ r: 255, g: 255, b: 255 });
  });
  it('retorna null para entrada inválida', () => {
    expect(parseColor('')).toBeNull();
    expect(parseColor('azul')).toBeNull();
  });
});

it('rotateHue gira o matiz', () => {
  expect(rotateHue({ r: 255, g: 0, b: 0 }, 120)).toEqual({
    r: 0,
    g: 255,
    b: 0,
  });
});
