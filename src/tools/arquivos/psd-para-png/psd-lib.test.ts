import { describe, expect, it } from 'vitest';
import {
  applyMask,
  blendToCanvas,
  flattenLayers,
  isUniform,
  layerPaths,
  sanitizeFileName,
  to8bit,
} from './psd-lib';

describe('flattenLayers', () => {
  const tree = [
    { name: 'Fundo', left: 0, top: 0, right: 10, bottom: 10 },
    {
      name: 'Grupo',
      hidden: true,
      children: [
        { name: 'Baixo', left: 2, top: 3, right: 6, bottom: 5 },
        { name: 'Cima', opacity: 0.5, effects: {} },
      ],
    },
  ];
  const { nodes, rootIds } = flattenLayers(tree);

  it('ordena como o painel do Photoshop (de cima para baixo)', () => {
    expect(nodes.map((n) => n.name)).toEqual([
      'Grupo',
      'Cima',
      'Baixo',
      'Fundo',
    ]);
    expect(nodes.map((n) => n.depth)).toEqual([0, 1, 1, 0]);
  });

  it('mantém ids de desenho de baixo para cima', () => {
    const byName = (name: string) => nodes.find((n) => n.name === name);
    expect(rootIds).toEqual([byName('Fundo')?.id, byName('Grupo')?.id]);
    expect(byName('Grupo')?.children).toEqual([
      byName('Baixo')?.id,
      byName('Cima')?.id,
    ]);
  });

  it('propaga visibilidade e lê medidas e notas', () => {
    const baixo = nodes.find((n) => n.name === 'Baixo');
    expect(baixo?.visible).toBe(false);
    expect(baixo?.hidden).toBe(false);
    expect(baixo?.width).toBe(4);
    expect(baixo?.height).toBe(2);
    expect(nodes.find((n) => n.name === 'Cima')?.notes).toContain(
      'efeitos não aplicados',
    );
    expect(nodes[0].blendMode).toBe('pass through');
  });

  it('gera caminhos únicos com pastas', () => {
    const paths = [...layerPaths(nodes).values()];
    expect(paths).toEqual([
      'Grupo/001 Cima.png',
      'Grupo/002 Baixo.png',
      '003 Fundo.png',
    ]);
  });
});

describe('pixels', () => {
  it('converte 16 e 32 bits para 8', () => {
    expect([...to8bit(new Uint16Array([65535, 0, 32896, 65535]))]).toEqual([
      255, 0, 128, 255,
    ]);
    const f = to8bit(new Float32Array([1, 0, 0.5, 0.5]));
    expect(f[0]).toBe(255);
    expect(f[2]).toBeGreaterThan(180);
    expect(f[3]).toBe(128);
  });

  it('aplica máscara com cor padrão fora dela', () => {
    const pixels = new Uint8ClampedArray([0, 0, 0, 255, 0, 0, 0, 255]);
    const mask = new Uint8ClampedArray([128, 128, 128, 255]);
    applyMask(
      pixels,
      { left: 0, top: 0, width: 2, height: 1 },
      mask,
      { left: 0, top: 0, width: 1, height: 1 },
      0,
    );
    expect(pixels[3]).toBe(128);
    expect(pixels[7]).toBe(0);
  });

  it('detecta imagem uniforme', () => {
    expect(
      isUniform(
        new Uint8ClampedArray([255, 255, 255, 255, 255, 255, 255, 255]),
      ),
    ).toBe(true);
    expect(
      isUniform(new Uint8ClampedArray([255, 255, 255, 255, 0, 255, 255, 255])),
    ).toBe(false);
  });
});

describe('nomes e mesclagem', () => {
  it('limpa nomes de arquivo', () => {
    expect(sanitizeFileName('a/b:c*?')).toBe('a_b_c__');
    expect(sanitizeFileName('  ..  ')).toBe('camada');
    expect(sanitizeFileName('Logo  final ')).toBe('Logo final');
  });

  it('mapeia modos de mesclagem', () => {
    expect(blendToCanvas('multiply')).toBe('multiply');
    expect(blendToCanvas('color dodge')).toBe('color-dodge');
    expect(blendToCanvas('linear burn')).toBe('source-over');
  });
});
