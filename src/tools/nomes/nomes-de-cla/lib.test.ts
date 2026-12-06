import { describe, expect, it } from 'vitest';
import { seeded } from '../_shared/random';
import {
  CLAN_STYLES,
  clanName,
  clanNames,
  englishPlural,
  makeTag,
} from './lib';

describe('makeTag', () => {
  it('usa as iniciais das palavras importantes', () => {
    expect(makeTag('Ordem do Dragão Dourado', 3)).toBe('ODD');
    expect(makeTag('Legião das Sombras', 2)).toBe('LS');
  });
  it('completa com consoantes quando faltam letras', () => {
    expect(makeTag('Ordem do Dragão', 3)).toBe('ODR');
    expect(makeTag('Sombras', 4)).toBe('SMBR');
  });
  it('remove acentos e corta no tamanho pedido', () => {
    expect(makeTag('Águia Ártica Feroz Indomável Noturna', 3)).toBe('AAF');
  });
});

describe('englishPlural', () => {
  it('cobre as regras básicas', () => {
    expect(englishPlural('Wolf')).toBe('Wolves');
    expect(englishPlural('Fox')).toBe('Foxes');
    expect(englishPlural('Abyss')).toBe('Abysses');
    expect(englishPlural('Raven')).toBe('Ravens');
  });
});

describe('clanNames', () => {
  it('gera nomes com tag no formato [ABC]', () => {
    for (const { value } of CLAN_STYLES) {
      const names = clanNames(
        { style: value, language: 'pt', tagLength: 3, showTag: true },
        10,
        seeded(4),
      );
      expect(names.length).toBe(10);
      for (const name of names) expect(name).toMatch(/^\[[A-Z0-9]{1,3}\] \S/);
    }
  });

  it('sem tag devolve só o nome', () => {
    const name = clanName(
      { style: 'epico', language: 'en', tagLength: 4, showTag: false },
      seeded(1),
    );
    expect(name.startsWith('[')).toBe(false);
  });

  it('concorda gênero: nada de "do Sombras" ou "da Dragão"', () => {
    const names = clanNames(
      { style: 'sombrio', language: 'pt', tagLength: 3, showTag: false },
      30,
      seeded(8),
    );
    for (const n of names) {
      expect(n).not.toMatch(/\bdo (Sombras|Trevas|Lua|Noite|Caveira|Cripta)\b/);
    }
  });
});
