import { describe, expect, it } from 'vitest';
import { formatBytes, parseNumber } from './format';

describe('parseNumber', () => {
  it('aceita vírgula e ponto', () => {
    expect(parseNumber('1,5')).toBe(1.5);
    expect(parseNumber('2.25')).toBe(2.25);
  });
  it('retorna NaN para vazio', () => {
    expect(parseNumber('  ')).toBeNaN();
  });
});

describe('formatBytes', () => {
  it('formata em KB', () => {
    expect(formatBytes(2048)).toBe('2 KB');
  });
});
