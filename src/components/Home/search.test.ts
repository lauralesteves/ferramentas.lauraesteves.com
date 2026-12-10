import { describe, expect, it } from 'vitest';
import { type ToolMeta, tools } from '../../tools/catalog';
import {
  countByCategory,
  matchesQuery,
  scoreTool,
  searchTools,
  suggestTools,
} from './search';

const cafe = tools.find((tool) => tool.slug === 'proporcao-de-cafe');

const fake = (overrides: Partial<ToolMeta>): ToolMeta => ({
  slug: 'ferramenta',
  name: 'Ferramenta',
  description: 'Descrição qualquer.',
  glyph: 'F',
  category: 'texto',
  ...overrides,
});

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

describe('scoreTool', () => {
  const nameStart = fake({ slug: 'a', name: 'PDF para imagem' });
  const nameWord = fake({ slug: 'b', name: 'Juntar PDFs' });
  const inName = fake({ slug: 'c', name: 'Extrator de xpdfy' });
  const keyword = fake({ slug: 'd', name: 'Outra', keywords: ['pdf'] });
  const description = fake({
    slug: 'e',
    name: 'Mais uma',
    description: 'Lê PDF.',
  });
  const slugOnly = fake({ slug: 'conversor-pdf', name: 'Conversor' });

  it('segue a ordem: começo do nome, palavra do nome, nome, keywords, resto', () => {
    const scores = [nameStart, nameWord, inName, keyword, description].map(
      (tool) => scoreTool(tool, 'pdf'),
    );
    expect(scores.every((score) => score > 0)).toBe(true);
    expect([...scores].sort((a, b) => b - a)).toEqual(scores);
    expect(new Set(scores).size).toBe(scores.length);
  });
  it('acha pelo slug', () => {
    expect(scoreTool(slugOnly, 'pdf')).toBeGreaterThan(0);
  });
  it('vale 0 quando falta uma palavra ou a busca está vazia', () => {
    expect(scoreTool(nameStart, 'pdf csv')).toBe(0);
    expect(scoreTool(nameStart, '   ')).toBe(0);
  });
  it('dá bônus para a frase inteira no nome', () => {
    const phrase = fake({ name: 'JSON para CSV' });
    const scattered = fake({ name: 'CSV para JSON' });
    expect(scoreTool(phrase, 'json para')).toBeGreaterThan(
      scoreTool(scattered, 'json para'),
    );
  });
});

describe('searchTools', () => {
  it('busca vazia devolve a lista na ordem original', () => {
    expect(searchTools(tools, '')).toBe(tools);
  });
  it('ordena pela pontuação', () => {
    const result = searchTools(tools, 'json');
    expect(result.length).toBeGreaterThan(3);
    expect(result[0]?.name.toLowerCase().startsWith('json')).toBe(true);
    const scores = result.map((tool) => scoreTool(tool, 'json'));
    expect([...scores].sort((a, b) => b - a)).toEqual(scores);
  });
  it('mantém a ordem do catálogo nos empates', () => {
    const result = searchTools(tools, 'pdf');
    const ties = result.filter(
      (tool) =>
        scoreTool(tool, 'pdf') === scoreTool(result[0] as ToolMeta, 'pdf'),
    );
    const order = ties.map((tool) => tools.indexOf(tool));
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });
});

describe('suggestTools', () => {
  it('limita a 8 sugestões por padrão', () => {
    expect(suggestTools('a')).toHaveLength(8);
  });
  it('não sugere nada com a busca vazia', () => {
    expect(suggestTools(' ')).toEqual([]);
  });
  it('põe primeiro o nome que começa com o termo', () => {
    expect(suggestTools('dividir')[0]?.slug).toBe('dividir-pdf');
  });
});

describe('countByCategory', () => {
  it('conta por categoria e soma o total', () => {
    const counts = countByCategory(tools);
    const total = Object.values(counts).reduce((sum, n) => sum + (n ?? 0), 0);
    expect(total).toBe(tools.length);
    expect(countByCategory([])).toEqual({});
  });
});
