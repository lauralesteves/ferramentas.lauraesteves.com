import { describe, expect, it } from 'vitest';
import { tools } from '../../tools/catalog';
import { matchesQuery } from './search';

const cafe = tools.find((tool) => tool.slug === 'proporcao-de-cafe');

describe('matchesQuery', () => {
  it('ignora acentos e caixa', () => {
    expect(cafe && matchesQuery(cafe, 'CAFE')).toBe(true);
  });
  it('exige todas as palavras', () => {
    expect(cafe && matchesQuery(cafe, 'café pdf')).toBe(false);
  });
  it('busca vazia mostra tudo', () => {
    expect(cafe && matchesQuery(cafe, '  ')).toBe(true);
  });
});
