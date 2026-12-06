import { describe, expect, it } from 'vitest';
import { convertCss, cssNumber, pxToRem, remToPx } from './lib';

describe('px ↔ rem', () => {
  it('converte com base 16 e base personalizada', () => {
    expect(pxToRem(24, 16)).toBe(1.5);
    expect(remToPx(2, 16)).toBe(32);
    expect(pxToRem(15, 10)).toBe(1.5);
  });
  it('cssNumber enxuga casas decimais', () => {
    expect(cssNumber(0.875)).toBe('0.875');
    expect(cssNumber(13 / 16)).toBe('0.8125');
    expect(cssNumber(1 / 3)).toBe('0.3333');
    expect(cssNumber(2)).toBe('2');
  });
});

describe('convertCss', () => {
  it('troca px por rem e conta as trocas', () => {
    const r = convertCss('a { margin: 16px -8px; font-size: 14px; }', {
      base: 16,
      keepUpTo: 0,
    });
    expect(r.output).toBe('a { margin: 1rem -0.5rem; font-size: 0.875rem; }');
    expect(r.count).toBe(3);
  });
  it('mantém bordas finas quando pedido e não mexe em nomes', () => {
    const r = convertCss('border: 1px solid; width: 32px; .mt-16px {}', {
      base: 16,
      keepUpTo: 1,
    });
    expect(r.output).toBe('border: 1px solid; width: 2rem; .mt-16px {}');
    expect(r.count).toBe(1);
  });
  it('aceita decimais', () => {
    expect(
      convertCss('gap: .5px 2.5px', { base: 16, keepUpTo: 0 }).output,
    ).toBe('gap: 0.0313rem 0.1563rem');
  });
});
