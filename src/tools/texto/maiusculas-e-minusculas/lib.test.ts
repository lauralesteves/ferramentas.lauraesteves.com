import { describe, expect, it } from 'vitest';
import {
  alternateCase,
  CONVERSIONS,
  camelCase,
  capitalizeWords,
  codeWords,
  constantCase,
  invertCase,
  kebabCase,
  pascalCase,
  sentenceCase,
  snakeCase,
  titleCase,
  upper,
} from './lib';

describe('caixa', () => {
  it('maiúsculas com acentos', () => {
    expect(upper('ação çã')).toBe('AÇÃO ÇÃ');
  });

  it('frase', () => {
    expect(sentenceCase('OLÁ MUNDO. TUDO BEM? sim!\nnova linha')).toBe(
      'Olá mundo. Tudo bem? Sim!\nNova linha',
    );
  });

  it('título em português', () => {
    expect(titleCase('o senhor dos anéis e a sociedade do anel')).toBe(
      'O Senhor dos Anéis e a Sociedade do Anel',
    );
    expect(titleCase('guarda-chuva de PRAIA: o retorno')).toBe(
      'Guarda-Chuva de Praia: O Retorno',
    );
  });

  it('cada palavra', () => {
    expect(capitalizeWords('joão da silva-santos')).toBe(
      'João Da Silva-Santos',
    );
  });

  it('inverter e alternar', () => {
    expect(invertCase('Olá Mundo')).toBe('oLÁ mUNDO');
    expect(alternateCase('abc d')).toBe('aBc D');
  });
});

describe('nomes de código', () => {
  it('separa palavras e tira acentos', () => {
    expect(codeWords('Preço Médio do  Café')).toEqual([
      'preco',
      'medio',
      'do',
      'cafe',
    ]);
    expect(codeWords('precoMedioHTTPServer')).toEqual([
      'preco',
      'medio',
      'http',
      'server',
    ]);
  });

  it('converte', () => {
    const s = 'Número de páginas';
    expect(camelCase(s)).toBe('numeroDePaginas');
    expect(pascalCase(s)).toBe('NumeroDePaginas');
    expect(snakeCase(s)).toBe('numero_de_paginas');
    expect(kebabCase(s)).toBe('numero-de-paginas');
    expect(constantCase(s)).toBe('NUMERO_DE_PAGINAS');
  });

  it('aplica linha por linha', () => {
    const camel = CONVERSIONS.find((c) => c.id === 'camel');
    expect(camel?.convert('primeiro nome\nsegundo nome')).toBe(
      'primeiroNome\nsegundoNome',
    );
  });
});
