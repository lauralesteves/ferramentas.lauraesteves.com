import { describe, expect, it } from 'vitest';
import {
  Base64Error,
  base64ToBytes,
  bytesToBase64,
  decodeToText,
  encodeText,
} from './a-base64';

describe('base64', () => {
  it('codifica UTF-8 corretamente', () => {
    expect(encodeText('Olá, mundo! ✓')).toBe('T2zDoSwgbXVuZG8hIOKckw==');
    expect(decodeToText('T2zDoSwgbXVuZG8hIOKckw==')).toBe('Olá, mundo! ✓');
  });

  it('suporta a variante URL-safe sem padding', () => {
    const bytes = new Uint8Array([0xfb, 0xff, 0xfe]);
    expect(bytesToBase64(bytes)).toBe('+//+');
    expect(bytesToBase64(bytes, true)).toBe('-__-');
    expect(Array.from(base64ToBytes('-__-'))).toEqual([0xfb, 0xff, 0xfe]);
    expect(decodeToText('YQ')).toBe('a');
  });

  it('ignora espaços e quebras de linha', () => {
    expect(decodeToText('b2kg\nbXVu ZG8=')).toBe('oi mundo');
  });

  it('rejeita entrada inválida com mensagem clara', () => {
    expect(() => base64ToBytes('ab$c')).toThrow(Base64Error);
    expect(() => base64ToBytes('ab$c')).toThrow(/posição 3/);
    expect(() => base64ToBytes('a=bc')).toThrow(/final/);
    expect(() => base64ToBytes('abcde')).toThrow(/Tamanho/);
  });

  it('devolve null para bytes que não são UTF-8', () => {
    expect(decodeToText('//79')).toBeNull();
  });
});
