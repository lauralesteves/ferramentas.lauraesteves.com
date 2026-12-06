import { describe, expect, it } from 'vitest';
import {
  base64Length,
  baseName,
  computeResize,
  linkedDimension,
  mimeForOriginal,
  normalizeHex,
  replaceExtension,
  savingsPercent,
  uniqueNames,
  validateDims,
  withSuffix,
} from './img-core';

describe('mimeForOriginal', () => {
  it('mantém JPG e WebP e cai em PNG no resto', () => {
    expect(mimeForOriginal('image/jpeg')).toBe('image/jpeg');
    expect(mimeForOriginal('image/webp')).toBe('image/webp');
    expect(mimeForOriginal('image/gif')).toBe('image/png');
    expect(mimeForOriginal('')).toBe('image/png');
  });
});

describe('nomes de arquivo', () => {
  it('troca a extensão', () => {
    expect(replaceExtension('foto.png', 'jpg')).toBe('foto.jpg');
    expect(replaceExtension('a.b.c.webp', 'jpg')).toBe('a.b.c.jpg');
    expect(replaceExtension('sem-extensao', 'png')).toBe('sem-extensao.png');
    expect(replaceExtension('.oculto', 'png')).toBe('.oculto.png');
  });

  it('nunca devolve nome vazio', () => {
    expect(baseName('   ')).toBe('imagem');
  });

  it('acrescenta sufixo', () => {
    expect(withSuffix('foto.png', '-800x600', 'jpg')).toBe('foto-800x600.jpg');
  });

  it('desduplica nomes', () => {
    expect(uniqueNames(['a.jpg', 'A.jpg', 'a.jpg', 'b.png'])).toEqual([
      'a.jpg',
      'A (2).jpg',
      'a (3).jpg',
      'b.png',
    ]);
  });
});

describe('savingsPercent', () => {
  it('calcula economia e aumento', () => {
    expect(savingsPercent(1000, 250)).toBe(75);
    expect(savingsPercent(1000, 1500)).toBe(-50);
    expect(savingsPercent(0, 10)).toBe(0);
  });
});

describe('computeResize', () => {
  const base = { width: Number.NaN, height: Number.NaN, percent: 100 };

  it('porcentagem', () => {
    expect(
      computeResize(1920, 1080, {
        ...base,
        mode: 'percent',
        percent: 50,
        keepRatio: true,
      }),
    ).toEqual({ width: 960, height: 540 });
  });

  it('só largura com proporção', () => {
    expect(
      computeResize(1920, 1080, {
        ...base,
        mode: 'pixels',
        width: 800,
        keepRatio: true,
      }),
    ).toEqual({ width: 800, height: 450 });
  });

  it('caixa máxima com proporção', () => {
    expect(
      computeResize(1000, 500, {
        ...base,
        mode: 'pixels',
        width: 400,
        height: 400,
        keepRatio: true,
      }),
    ).toEqual({ width: 400, height: 200 });
  });

  it('sem proporção usa os valores e completa com o original', () => {
    expect(
      computeResize(1000, 500, {
        ...base,
        mode: 'pixels',
        width: 300,
        keepRatio: false,
      }),
    ).toEqual({ width: 300, height: 500 });
  });

  it('nunca chega a zero', () => {
    expect(
      computeResize(10, 10, {
        ...base,
        mode: 'percent',
        percent: 1,
        keepRatio: true,
      }),
    ).toEqual({ width: 1, height: 1 });
  });
});

describe('linkedDimension', () => {
  it('mantém a proporção', () => {
    expect(linkedDimension(1920, 1080, 'width', 1280)).toBe(720);
    expect(linkedDimension(1920, 1080, 'height', 540)).toBe(960);
    expect(Number.isNaN(linkedDimension(1920, 1080, 'width', 0))).toBe(true);
  });
});

describe('validateDims', () => {
  it('aceita tamanhos normais e recusa extremos', () => {
    expect(validateDims(800, 600)).toBeNull();
    expect(validateDims(0, 600)).not.toBeNull();
    expect(validateDims(20000, 10)).not.toBeNull();
    expect(validateDims(12000, 12000)).not.toBeNull();
  });
});

describe('normalizeHex', () => {
  it('normaliza formatos curtos e longos', () => {
    expect(normalizeHex('#FFF')).toBe('#ffffff');
    expect(normalizeHex('a1b2c3')).toBe('#a1b2c3');
    expect(normalizeHex('xyz')).toBeNull();
  });
});

describe('base64Length', () => {
  it('cresce 4/3 com preenchimento', () => {
    expect(base64Length(0)).toBe(0);
    expect(base64Length(1)).toBe(4);
    expect(base64Length(3)).toBe(4);
    expect(base64Length(4)).toBe(8);
  });
});
