import { describe, expect, it } from 'vitest';
import { seeded } from '../_shared/random';
import { podcastName, podcastNames, THEMES } from './lib';

describe('podcastNames', () => {
  it('gera a quantidade pedida, sem repetir', () => {
    const names = podcastNames(
      { theme: 'tecnologia', style: 'misto' },
      20,
      seeded(1),
    );
    expect(names).toHaveLength(20);
    expect(new Set(names).size).toBe(20);
  });

  it('é determinístico com a mesma semente', () => {
    const a = podcastNames(
      { theme: 'humor', style: 'criativo' },
      5,
      seeded(42),
    );
    const b = podcastNames(
      { theme: 'humor', style: 'criativo' },
      5,
      seeded(42),
    );
    expect(a).toEqual(b);
  });

  it('estilo "cast" junta a palavra com um sufixo', () => {
    const rng = seeded(7);
    for (let i = 0; i < 30; i += 1) {
      expect(podcastName({ theme: 'games', style: 'cast' }, rng)).toMatch(
        /(Cast|Pod|Talk|FM)/,
      );
    }
  });

  it('usa o nome de quem apresenta quando informado', () => {
    const names = podcastNames(
      { theme: 'geral', style: 'direto', host: 'Ana' },
      30,
      seeded(3),
    );
    expect(names.some((n) => n.includes('Ana'))).toBe(true);
  });

  it('concorda o artigo com o gênero da palavra', () => {
    const rng = seeded(9);
    for (const { value } of THEMES) {
      for (let i = 0; i < 50; i += 1) {
        const name = podcastName({ theme: value, style: 'direto' }, rng);
        expect(name).not.toMatch(/\bdo (Nuvem|Rede|Aula|Mesa|Série|Fase)\b/);
      }
    }
  });
});
