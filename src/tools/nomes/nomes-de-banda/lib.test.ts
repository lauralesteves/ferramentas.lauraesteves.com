import { describe, expect, it } from 'vitest';
import { seeded } from '../_shared/random';
import { bandName, bandNames, GENRES, pluralizeAdjective } from './lib';

describe('pluralizeAdjective', () => {
  it('cobre as terminações usadas nas listas', () => {
    expect(pluralizeAdjective('elétrico')).toBe('elétricos');
    expect(pluralizeAdjective('selvagem')).toBe('selvagens');
    expect(pluralizeAdjective('azul')).toBe('azuis');
    expect(pluralizeAdjective('invisível')).toBe('invisíveis');
    expect(pluralizeAdjective('veloz')).toBe('velozes');
    expect(pluralizeAdjective('de raiz')).toBe('de raiz');
  });
});

describe('bandNames', () => {
  it('gera nomes únicos para todos os gêneros e idiomas', () => {
    for (const { value } of GENRES) {
      for (const language of ['pt', 'en', 'misto'] as const) {
        const names = bandNames({ genre: value, language }, 10, seeded(5));
        expect(names.length).toBeGreaterThanOrEqual(8);
        expect(new Set(names).size).toBe(names.length);
        for (const name of names) expect(name.trim()).not.toBe('');
      }
    }
  });

  it('em inglês não usa palavras com acento', () => {
    const rng = seeded(11);
    for (let i = 0; i < 100; i += 1) {
      expect(bandName({ genre: 'rock', language: 'en' }, rng)).not.toMatch(
        /[áéíóúãõç]/i,
      );
    }
  });

  it('sertanejo às vezes vira dupla', () => {
    const names = bandNames(
      { genre: 'sertanejo', language: 'pt' },
      30,
      seeded(2),
    );
    expect(names.some((n) => n.includes(' & '))).toBe(true);
  });
});
