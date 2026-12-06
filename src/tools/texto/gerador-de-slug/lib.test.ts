import { describe, expect, it } from 'vitest';
import { slugify, slugifyLines } from './lib';

describe('slugify', () => {
  it('remove acentos e pontuação', () => {
    expect(slugify('Ação & Reação: o Guia Definitivo!')).toBe(
      'acao-e-reacao-o-guia-definitivo',
    );
    expect(slugify('  São Paulo — 2026  ')).toBe('sao-paulo-2026');
    expect(slugify("D'água é ótima")).toBe('dagua-e-otima');
    expect(slugify('Straße')).toBe('strasse');
    expect(slugify('!!!')).toBe('');
  });

  it('aceita opções', () => {
    expect(slugify('Pão de Queijo', { separator: '_' })).toBe('pao_de_queijo');
    expect(slugify('Pão de Queijo', { lowercase: false })).toBe(
      'Pao-de-Queijo',
    );
    expect(
      slugify('Como fazer pão de queijo em casa', { removeStopwords: true }),
    ).toBe('como-fazer-pao-queijo-casa');
    expect(slugify('de a o', { removeStopwords: true })).toBe('de-a-o');
  });

  it('corta em fim de palavra', () => {
    expect(slugify('um titulo bem comprido demais', { maxLength: 15 })).toBe(
      'um-titulo-bem',
    );
    expect(slugify('supercalifragilistico', { maxLength: 5 })).toBe('super');
  });
});

describe('slugifyLines', () => {
  it('gera um por linha e desambigua repetidos', () => {
    expect(slugifyLines('Olá Mundo\n\nolá mundo\nOutro')).toEqual([
      'ola-mundo',
      'ola-mundo-2',
      'outro',
    ]);
    expect(slugifyLines('a\na', {}, false)).toEqual(['a', 'a']);
  });
});
