import { describe, expect, it } from 'vitest';
import {
  cornerRadius,
  encodeIco,
  graphemes,
  htmlSnippet,
  webManifest,
} from './lib';

const fakePng = (n: number, fill: number) => new Uint8Array(n).fill(fill);

describe('encodeIco', () => {
  it('escreve cabeçalho, entradas e dados na ordem certa', () => {
    const a = fakePng(10, 1);
    const b = fakePng(20, 2);
    const ico = encodeIco([
      { size: 16, png: a },
      { size: 256, png: b },
    ]);
    const view = new DataView(ico.buffer);
    expect(ico.length).toBe(6 + 16 * 2 + 30);
    expect(view.getUint16(0, true)).toBe(0);
    expect(view.getUint16(2, true)).toBe(1);
    expect(view.getUint16(4, true)).toBe(2);
    // Primeira entrada: 16×16, 32 bpp, 10 bytes, começa em 38.
    expect(ico[6]).toBe(16);
    expect(ico[7]).toBe(16);
    expect(view.getUint16(6 + 4, true)).toBe(1);
    expect(view.getUint16(6 + 6, true)).toBe(32);
    expect(view.getUint32(6 + 8, true)).toBe(10);
    expect(view.getUint32(6 + 12, true)).toBe(38);
    // Segunda entrada: 256 vira 0.
    expect(ico[22]).toBe(0);
    expect(view.getUint32(22 + 12, true)).toBe(48);
    expect(ico[38]).toBe(1);
    expect(ico[48]).toBe(2);
  });

  it('recusa tamanhos fora de 1 a 256', () => {
    expect(() => encodeIco([{ size: 512, png: fakePng(1, 0) }])).toThrow(
      RangeError,
    );
  });
});

describe('manifest e HTML', () => {
  it('gera um site.webmanifest válido', () => {
    const json = JSON.parse(
      webManifest({
        name: 'Minha Loja',
        shortName: '',
        themeColor: '#a955ff',
        backgroundColor: '#ffffff',
      }),
    );
    expect(json.name).toBe('Minha Loja');
    expect(json.short_name).toBe('Minha Loja');
    expect(json.icons).toHaveLength(2);
    expect(json.icons[1].sizes).toBe('512x512');
    expect(json.theme_color).toBe('#a955ff');
  });

  it('snippet aponta para todos os arquivos', () => {
    const html = htmlSnippet('#000000');
    for (const file of [
      'favicon.ico',
      'favicon-32x32.png',
      'apple-touch-icon.png',
      'site.webmanifest',
    ]) {
      expect(html).toContain(file);
    }
    expect(html).toContain('content="#000000"');
  });
});

it('cornerRadius por forma', () => {
  expect(cornerRadius('circulo', 100)).toBe(50);
  expect(cornerRadius('quadrado', 100)).toBe(0);
  expect(cornerRadius('arredondado', 100)).toBeCloseTo(22);
});

it('graphemes conta emojis compostos como um', () => {
  expect(graphemes('👩‍💻abc', 2)).toBe('👩‍💻a');
  expect(graphemes('LE', 3)).toBe('LE');
});
