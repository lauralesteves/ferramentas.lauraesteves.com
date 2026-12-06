import { describe, expect, it } from 'vitest';
import { convertDecimal, convertDelimiter } from './lib';

const base = {
  from: 'auto' as const,
  to: ',' as const,
  quoteAll: false,
  lineEnding: '\n' as const,
  decimal: 'keep' as const,
};

describe('convertDecimal', () => {
  it('converte só números', () => {
    expect(convertDecimal('1.234,56', 'toDot')).toBe('1234.56');
    expect(convertDecimal('12,5', 'toDot')).toBe('12.5');
    expect(convertDecimal('Rua A, 12', 'toDot')).toBe('Rua A, 12');
    expect(convertDecimal('1,234.56', 'toComma')).toBe('1234,56');
    expect(convertDecimal('3.14', 'toComma')).toBe('3,14');
    expect(convertDecimal('2024', 'toComma')).toBe('2024');
  });
});

describe('convertDelimiter', () => {
  it('converte ; em , colocando aspas onde precisa', () => {
    const r = convertDelimiter('nome;preço\nCafé, forte;12,50', base);
    expect(r.from).toBe(';');
    expect(r.output).toBe('nome,preço\n"Café, forte","12,50"');
  });
  it('troca a vírgula decimal por ponto', () => {
    const r = convertDelimiter('nome;preço\nCafé;12,50', {
      ...base,
      decimal: 'toDot',
    });
    expect(r.output).toBe('nome,preço\nCafé,12.50');
  });
  it('converte , em tabulação com CRLF', () => {
    const r = convertDelimiter('a,b\n1,"x\ny"', {
      ...base,
      to: '\t',
      lineEnding: '\r\n',
    });
    expect(r.output).toBe('a\tb\r\n1\t"x\ny"');
  });
  it('aponta linhas com colunas a mais ou a menos', () => {
    expect(convertDelimiter('a,b\n1\n2,3', base).ragged).toEqual([2]);
  });
});
