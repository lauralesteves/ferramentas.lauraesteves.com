import { describe, expect, it } from 'vitest';
import { exportPalette, HARMONIES, palette } from './lib';

const red = { r: 255, g: 0, b: 0 };

describe('palette', () => {
  it('complementar inclui a cor oposta', () => {
    const p = palette(red, 'complementar');
    expect(p[0]).toBe('#ff0000');
    expect(p).toContain('#00ffff');
  });
  it('tríade e tétrade giram o matiz', () => {
    expect(palette(red, 'triade')).toEqual(['#ff0000', '#00ff00', '#0000ff']);
    expect(palette(red, 'tetrade')).toEqual([
      '#ff0000',
      '#80ff00',
      '#00ffff',
      '#8000ff',
    ]);
  });
  it('monocromática mantém o matiz e varia a luz', () => {
    const p = palette({ r: 0, g: 0, b: 255 }, 'monocromatica');
    expect(p.length).toBeGreaterThanOrEqual(4);
    expect(p).toContain('#0000ff');
  });
  it('todas as harmonias devolvem HEX válidos', () => {
    for (const { value } of HARMONIES) {
      for (const c of palette({ r: 250, g: 250, b: 250 }, value)) {
        expect(c).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
  });
});

describe('exportPalette', () => {
  const colors = ['#ff0000', '#00ff00'];
  it('CSS variables', () => {
    expect(exportPalette(colors, 'css', 'marca')).toBe(
      ':root {\n  --marca-1: #ff0000;\n  --marca-2: #00ff00;\n}',
    );
  });
  it('SCSS, JSON e Tailwind', () => {
    expect(exportPalette(colors, 'scss')).toBe(
      '$cor-1: #ff0000;\n$cor-2: #00ff00;',
    );
    expect(JSON.parse(exportPalette(colors, 'json'))).toEqual({
      'cor-1': '#ff0000',
      'cor-2': '#00ff00',
    });
    expect(exportPalette(colors, 'tailwind')).toContain(
      '--color-cor-1: #ff0000;',
    );
  });
});
