import { describe, expect, it } from 'vitest';
import {
  lengthToPx,
  looksLikeSvg,
  parseSvgSize,
  parseViewBox,
  prepareSvg,
} from './svg';

describe('lengthToPx', () => {
  it('entende px, sem unidade e unidades métricas', () => {
    expect(lengthToPx('200')).toBe(200);
    expect(lengthToPx('50.5px')).toBe(50.5);
    expect(lengthToPx('2.54cm')).toBeCloseTo(96);
    expect(lengthToPx('10mm')).toBeCloseTo(37.795, 2);
    expect(lengthToPx('100%')).toBeNull();
    expect(lengthToPx('2em')).toBeNull();
    expect(lengthToPx(null)).toBeNull();
  });
});

describe('parseViewBox', () => {
  it('aceita espaços e vírgulas', () => {
    expect(parseViewBox('0 0 24 24')).toEqual({ width: 24, height: 24 });
    expect(parseViewBox('0,0,100,50')).toEqual({ width: 100, height: 50 });
    expect(parseViewBox('0 0 0 10')).toBeNull();
    expect(parseViewBox('lixo')).toBeNull();
  });
});

describe('parseSvgSize', () => {
  it('usa largura e altura', () => {
    expect(
      parseSvgSize('<svg width="120" height="80" viewBox="0 0 24 24"></svg>'),
    ).toEqual({ width: 120, height: 80 });
  });
  it('cai no viewBox', () => {
    expect(parseSvgSize('<svg viewBox="0 0 24 12"></svg>')).toEqual({
      width: 24,
      height: 12,
    });
  });
  it('completa a altura pela proporção do viewBox', () => {
    expect(parseSvgSize('<svg width="48" viewBox="0 0 24 12"></svg>')).toEqual({
      width: 48,
      height: 24,
    });
  });
  it('ignora stroke-width', () => {
    expect(
      parseSvgSize('<svg stroke-width="2" viewBox="0 0 10 10"></svg>'),
    ).toEqual({ width: 10, height: 10 });
  });
  it('sem nada usa 300 × 150', () => {
    expect(parseSvgSize('<svg></svg>')).toEqual({ width: 300, height: 150 });
  });
});

describe('looksLikeSvg', () => {
  it('reconhece SVG com prólogo XML', () => {
    expect(
      looksLikeSvg('<?xml version="1.0"?>\n<svg xmlns="x"><g/></svg>\n'),
    ).toBe(true);
    expect(looksLikeSvg('<html></html>')).toBe(false);
  });
});

describe('prepareSvg', () => {
  it('troca largura/altura e acrescenta viewBox e xmlns', () => {
    const out = prepareSvg(
      '<svg width="10" height="5"><rect/></svg>',
      400,
      200,
    );
    expect(out).toContain('width="400"');
    expect(out).toContain('height="200"');
    expect(out).toContain('viewBox="0 0 10 5"');
    expect(out).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(out).not.toContain('width="10"');
    expect(out.endsWith('<rect/></svg>')).toBe(true);
  });
  it('mantém viewBox e stroke-width existentes', () => {
    const out = prepareSvg(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" stroke-width="2"/>',
      96,
      96,
    );
    expect(out).toContain('viewBox="0 0 24 24"');
    expect(out).toContain('stroke-width="2"');
    expect(out).toMatch(/width="96" height="96"\/>$/);
  });
});
