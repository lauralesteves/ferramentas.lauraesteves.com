import { describe, expect, it } from 'vitest';
import {
  checkDocument,
  formatDocument,
  isValidCnpj,
  isValidCpf,
} from './documento';
import { reaisPorExtenso } from './extenso';

describe('CPF e CNPJ', () => {
  it('valida dígitos', () => {
    expect(isValidCpf('529.982.247-25')).toBe(true);
    expect(isValidCpf('529.982.247-24')).toBe(false);
    expect(isValidCpf('111.111.111-11')).toBe(false);
    expect(isValidCnpj('11.222.333/0001-81')).toBe(true);
    expect(isValidCnpj('11.222.333/0001-82')).toBe(false);
  });

  it('classifica e formata', () => {
    expect(checkDocument('52998224725')).toBe('cpf');
    expect(checkDocument('11222333000181')).toBe('cnpj');
    expect(checkDocument('')).toBe('vazio');
    expect(checkDocument('123')).toBe('invalido');
    expect(formatDocument('52998224725')).toBe('529.982.247-25');
    expect(formatDocument('11222333000181')).toBe('11.222.333/0001-81');
  });
});

describe('reaisPorExtenso', () => {
  it.each([
    [1, 'um real'],
    [2.5, 'dois reais e cinquenta centavos'],
    [0.01, 'um centavo'],
    [100, 'cem reais'],
    [101, 'cento e um reais'],
    [1000, 'mil reais'],
    [1500, 'mil e quinhentos reais'],
    [2350, 'dois mil, trezentos e cinquenta reais'],
    [3200.9, 'três mil e duzentos reais e noventa centavos'],
    [1_000_000, 'um milhão de reais'],
    [21_015, 'vinte e um mil e quinze reais'],
  ])('%s', (v, txt) => {
    expect(reaisPorExtenso(v)).toBe(txt);
  });
});
