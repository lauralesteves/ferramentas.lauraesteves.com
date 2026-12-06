import { describe, expect, it } from 'vitest';
import {
  agree,
  noun,
  ofThe,
  pluralizeAdjective,
  stripAccents,
} from './grammar';
import { titleCase, unique } from './random';

describe('grammar', () => {
  it('lê gênero e número', () => {
    expect(noun('lobos:mp')).toEqual({
      word: 'lobos',
      gender: 'm',
      plural: true,
    });
    expect(ofThe(noun('coroa:f'))).toBe('da');
    expect(ofThe(noun('sombras:fp'))).toBe('das');
    expect(ofThe(noun('dragão'))).toBe('do');
  });

  it('pluraliza e concorda adjetivos', () => {
    expect(pluralizeAdjective('selvagem')).toBe('selvagens');
    expect(pluralizeAdjective('azul')).toBe('azuis');
    expect(pluralizeAdjective('implacável')).toBe('implacáveis');
    expect(pluralizeAdjective('feroz')).toBe('ferozes');
    expect(pluralizeAdjective('de elite')).toBe('de elite');
    expect(agree(['sombrio', 'sombria'], noun('trevas:fp'))).toBe('sombrias');
  });

  it('remove acentos', () => {
    expect(stripAccents('Legião Ção')).toBe('Legiao Cao');
  });
});

describe('random helpers', () => {
  it('titleCase mantém preposições em minúsculo', () => {
    expect(titleCase('ordem do dragão dourado')).toBe(
      'Ordem do Dragão Dourado',
    );
  });
  it('unique não repete e desiste quando acaba a variedade', () => {
    let i = 0;
    expect(unique(5, () => `n${i++ % 3}`)).toEqual(['n0', 'n1', 'n2']);
  });
});
