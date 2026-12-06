import { describe, expect, it } from 'vitest';
import { colorScale, pushRecent, scaleToCss } from './lib';

describe('colorScale', () => {
  it('gera 10 degraus do claro ao escuro', () => {
    const scale = colorScale({ h: 0, s: 100, l: 50 });
    expect(scale).toHaveLength(10);
    expect(scale[5]).toEqual({ step: 500, hex: '#ff0000' });
    expect(scale[0].hex > scale[9].hex).toBe(true);
  });
});

describe('pushRecent', () => {
  it('coloca no topo sem duplicar e respeita o limite', () => {
    expect(pushRecent(['#111111', '#222222'], '#222222')).toEqual([
      '#222222',
      '#111111',
    ]);
    expect(pushRecent(['a', 'b', 'c'], 'd', 3)).toEqual(['d', 'a', 'b']);
  });
});

it('scaleToCss gera variáveis CSS', () => {
  const css = scaleToCss('Marca Principal', [{ step: 500, hex: '#ff0000' }]);
  expect(css).toBe(':root {\n  --marca-principal-500: #ff0000;\n}');
});
