import { describe, expect, it } from 'vitest';
import {
  bitLength,
  codesToText,
  formatInteger,
  parseInteger,
  textToCodes,
} from './lib';

describe('parseInteger', () => {
  it('lê bases com prefixos, sinal e separadores', () => {
    expect(parseInteger('1010', 2)).toBe(10n);
    expect(parseInteger('0b1111_0000', 2)).toBe(240n);
    expect(parseInteger('0xFF', 16)).toBe(255n);
    expect(parseInteger('-777', 8)).toBe(-511n);
    expect(parseInteger('1 000 000', 10)).toBe(1000000n);
    expect(parseInteger('12345678901234567890123', 10)).toBe(
      12345678901234567890123n,
    );
  });

  it('rejeita dígitos fora da base', () => {
    expect(parseInteger('102', 2)).toBeNull();
    expect(parseInteger('8', 8)).toBeNull();
    expect(parseInteger('xyz', 16)).toBeNull();
    expect(parseInteger('', 10)).toBeNull();
  });
});

describe('formatInteger', () => {
  it('agrupa dígitos', () => {
    expect(formatInteger(10n, 2, { group: true })).toBe('1010');
    expect(formatInteger(255n, 2, { group: true })).toBe('1111 1111');
    expect(formatInteger(1234567n, 10, { group: true })).toBe('1.234.567');
    expect(formatInteger(-48879n, 16, { upper: true })).toBe('-BEEF');
    expect(bitLength(255n)).toBe(8);
  });
});

describe('texto', () => {
  it('converte texto em bytes e de volta', () => {
    expect(textToCodes('Oi', 2)).toBe('01001111 01101001');
    expect(textToCodes('é', 16)).toBe('c3 a9');
    expect(textToCodes('A', 10)).toBe('65');
    expect(codesToText('01001111 01101001', 2)).toBe('Oi');
    expect(codesToText('0100111101101001', 2)).toBe('Oi');
    expect(codesToText('c3a9', 16)).toBe('é');
    expect(codesToText('79, 105', 10)).toBe('Oi');
  });

  it('explica erros', () => {
    expect(() => codesToText('012', 2)).toThrow(/item 1/);
    expect(() => codesToText('300', 10)).toThrow(/0 a 255/);
    expect(() => codesToText('ff', 16)).toThrow(/UTF-8/);
  });
});
