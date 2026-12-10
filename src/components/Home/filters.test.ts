import { describe, expect, it } from 'vitest';
import {
  homeHref,
  isLegacyCategoryHash,
  parseFilters,
  serializeFilters,
} from './filters';

describe('parseFilters', () => {
  it('lê busca e categoria', () => {
    expect(parseFilters('?q=pdf&categoria=arquivos')).toEqual({
      q: 'pdf',
      categoria: 'arquivos',
    });
  });
  it('decodifica a busca', () => {
    expect(parseFilters('?q=caf%C3%A9+forte').q).toBe('café forte');
  });
  it('sem parâmetros não filtra nada', () => {
    expect(parseFilters('')).toEqual({ q: '', categoria: null });
  });
  it('ignora categoria desconhecida', () => {
    expect(parseFilters('?categoria=foo').categoria).toBeNull();
  });
  it('aceita o hash dos links antigos', () => {
    expect(parseFilters('', '#design').categoria).toBe('design');
    expect(parseFilters('?q=cor', '#dia-a-dia')).toEqual({
      q: 'cor',
      categoria: 'dia-a-dia',
    });
  });
  it('o parâmetro vence o hash e hash qualquer não filtra', () => {
    expect(parseFilters('?categoria=texto', '#design').categoria).toBe('texto');
    expect(parseFilters('', '#conteudo').categoria).toBeNull();
    expect(parseFilters('', '#%E0%A4%A').categoria).toBeNull();
  });
});

describe('isLegacyCategoryHash', () => {
  it('só reconhece ids de categoria', () => {
    expect(isLegacyCategoryHash('#nomes')).toBe(true);
    expect(isLegacyCategoryHash('#todas')).toBe(false);
    expect(isLegacyCategoryHash('')).toBe(false);
  });
});

describe('serializeFilters', () => {
  it('sem filtro vira string vazia', () => {
    expect(serializeFilters({ q: '', categoria: null })).toBe('');
    expect(serializeFilters({ q: '   ', categoria: null })).toBe('');
  });
  it('monta busca e categoria, nessa ordem', () => {
    expect(serializeFilters({ q: 'pdf', categoria: 'arquivos' })).toBe(
      '?q=pdf&categoria=arquivos',
    );
  });
  it('preserva o espaço digitado', () => {
    expect(serializeFilters({ q: 'café ', categoria: null })).toBe(
      '?q=caf%C3%A9+',
    );
  });
  it('ida e volta dá o mesmo estado', () => {
    const filters = { q: 'json & csv', categoria: 'desenvolvimento' } as const;
    expect(parseFilters(serializeFilters(filters))).toEqual(filters);
  });
});

describe('homeHref', () => {
  it('aponta para a home', () => {
    expect(homeHref({})).toBe('/');
    expect(homeHref({ categoria: 'design' })).toBe('/?categoria=design');
    expect(homeHref({ q: 'senha' })).toBe('/?q=senha');
  });
});
