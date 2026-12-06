import { describe, expect, it } from 'vitest';
import {
  currencyToWords,
  integerToWords,
  numberToWords,
  ordinalToWords,
  parseInput,
} from './lib';

const words = (input: string, opts = {}) => {
  const r = numberToWords(input, opts);
  return r.ok ? r.text : `ERRO: ${r.error}`;
};
const reais = (input: string) => {
  const r = currencyToWords(input);
  return r.ok ? r.text : `ERRO: ${r.error}`;
};
const ord = (input: string, g: 'm' | 'f' = 'm') => {
  const r = ordinalToWords(input, g);
  return r.ok ? r.text : 'ERRO';
};

describe('integerToWords', () => {
  it.each([
    ['0', 'zero'],
    ['1', 'um'],
    ['10', 'dez'],
    ['14', 'catorze'],
    ['16', 'dezesseis'],
    ['21', 'vinte e um'],
    ['100', 'cem'],
    ['101', 'cento e um'],
    ['110', 'cento e dez'],
    ['199', 'cento e noventa e nove'],
    ['200', 'duzentos'],
    ['555', 'quinhentos e cinquenta e cinco'],
    ['1000', 'mil'],
    ['1001', 'mil e um'],
    ['1010', 'mil e dez'],
    ['1100', 'mil e cem'],
    ['1101', 'mil cento e um'],
    ['1200', 'mil e duzentos'],
    ['1234', 'mil duzentos e trinta e quatro'],
    ['2000', 'dois mil'],
    ['10000', 'dez mil'],
    ['100000', 'cem mil'],
    ['100100', 'cem mil e cem'],
    ['101000', 'cento e um mil'],
    ['999999', 'novecentos e noventa e nove mil novecentos e noventa e nove'],
    ['1000000', 'um milhão'],
    ['1000001', 'um milhão e um'],
    ['1500000', 'um milhão e quinhentos mil'],
    [
      '1234567',
      'um milhão duzentos e trinta e quatro mil quinhentos e sessenta e sete',
    ],
    ['2000000', 'dois milhões'],
    ['2000000000', 'dois bilhões'],
    ['1000000000000', 'um trilhão'],
    ['1001000', 'um milhão e mil'],
  ])('%s → %s', (input, expected) => {
    expect(integerToWords(input)).toBe(expected);
  });

  it('flexiona no feminino só até os milhares', () => {
    expect(integerToWords('2201', 'f')).toBe('duas mil duzentas e uma');
    expect(integerToWords('2000000', 'f')).toBe('dois milhões');
    expect(integerToWords('100', 'f')).toBe('cem');
    expect(integerToWords('101', 'f')).toBe('cento e uma');
  });
});

describe('parseInput', () => {
  it('entende formatos brasileiros', () => {
    expect(parseInput('1.234.567,89')).toEqual({
      negative: false,
      int: '1234567',
      frac: '89',
    });
    expect(parseInput('1.000')).toEqual({
      negative: false,
      int: '1000',
      frac: '',
    });
    expect(parseInput('3.14')).toEqual({
      negative: false,
      int: '3',
      frac: '14',
    });
    expect(parseInput('-0,5')).toEqual({ negative: true, int: '0', frac: '5' });
    expect(parseInput('R$ 10,00')).toEqual({
      negative: false,
      int: '10',
      frac: '00',
    });
    expect(parseInput(',5')).toEqual({ negative: false, int: '0', frac: '5' });
  });

  it('rejeita lixo', () => {
    expect(parseInput('')).toBeNull();
    expect(parseInput('abc')).toBeNull();
    expect(parseInput('1,2,3')).toBeNull();
    expect(parseInput('12.34.5')).toBeNull();
  });
});

describe('numberToWords', () => {
  it('lê decimais com vírgula', () => {
    expect(words('3,14')).toBe('três vírgula catorze');
    expect(words('0,05')).toBe('zero vírgula zero cinco');
    expect(words('2,50')).toBe('dois vírgula cinco');
    expect(words('-7')).toBe('menos sete');
    expect(words('-0')).toBe('zero');
  });

  it('lê decimais como fração', () => {
    const f = { decimalStyle: 'fracao' as const };
    expect(words('3,14', f)).toBe('três inteiros e catorze centésimos');
    expect(words('1,5', f)).toBe('um inteiro e cinco décimos');
    expect(words('0,001', f)).toBe('um milésimo');
    expect(words('0,0025', f)).toBe('vinte e cinco décimos de milésimo');
  });

  it('avisa quando passa dos limites', () => {
    expect(numberToWords('1'.repeat(40)).ok).toBe(false);
    expect(numberToWords('0,1234567891').ok).toBe(false);
  });
});

describe('currencyToWords', () => {
  it.each([
    ['0', 'zero real'],
    ['1', 'um real'],
    ['2', 'dois reais'],
    ['1,50', 'um real e cinquenta centavos'],
    ['0,05', 'cinco centavos'],
    ['0,01', 'um centavo'],
    ['100', 'cem reais'],
    ['101,01', 'cento e um reais e um centavo'],
    ['1.000', 'mil reais'],
    ['1.000.000', 'um milhão de reais'],
    ['2.000.000,10', 'dois milhões de reais e dez centavos'],
    ['1.500.000', 'um milhão e quinhentos mil reais'],
    ['1.000.001', 'um milhão e um reais'],
    ['3.000.000.000', 'três bilhões de reais'],
    ['1,999', 'dois reais'],
    ['0,994', 'noventa e nove centavos'],
  ])('%s → %s', (input, expected) => {
    expect(reais(input)).toBe(expected);
  });
});

describe('ordinalToWords', () => {
  it.each([
    ['1', 'primeiro'],
    ['10', 'décimo'],
    ['11', 'décimo primeiro'],
    ['23', 'vigésimo terceiro'],
    ['100', 'centésimo'],
    ['123', 'centésimo vigésimo terceiro'],
    ['1000', 'milésimo'],
    ['1001', 'milésimo primeiro'],
    ['2000', 'dois milésimo'],
    ['999', 'nongentésimo nonagésimo nono'],
  ])('%s → %s', (input, expected) => {
    expect(ord(input)).toBe(expected);
  });

  it('flexiona no feminino', () => {
    expect(ord('2', 'f')).toBe('segunda');
    expect(ord('41', 'f')).toBe('quadragésima primeira');
    expect(ord('2004', 'f')).toBe('duas milésima quarta');
    expect(ord('9', 'f')).toBe('nona');
    expect(ord('7', 'f')).toBe('sétima');
  });

  it('rejeita zero, negativos e decimais', () => {
    expect(ord('0')).toBe('ERRO');
    expect(ord('-3')).toBe('ERRO');
    expect(ord('2,5')).toBe('ERRO');
    expect(ord('1000000')).toBe('ERRO');
  });
});
