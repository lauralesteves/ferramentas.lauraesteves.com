import { describe, expect, it } from 'vitest';
import { defaultOptions, flatten, jsonToCsv } from './lib';

describe('flatten', () => {
  it('achata objetos com ponto', () => {
    const flat = flatten({ a: 1, b: { c: 2, d: { e: 'x' } } }, 'index');
    expect(Object.fromEntries(flat)).toEqual({ a: 1, 'b.c': 2, 'b.d.e': 'x' });
  });
  it('trata listas nos três modos', () => {
    const v = { tags: ['a', 'b'] };
    expect(Object.fromEntries(flatten(v, 'index'))).toEqual({
      'tags.0': 'a',
      'tags.1': 'b',
    });
    expect(Object.fromEntries(flatten(v, 'json'))).toEqual({
      tags: '["a","b"]',
    });
    expect(Object.fromEntries(flatten(v, 'join'))).toEqual({ tags: 'a | b' });
  });
});

describe('jsonToCsv', () => {
  it('une colunas de todos os registros', () => {
    const r = jsonToCsv(
      '[{"nome":"Ana","idade":30},{"nome":"Bia","cidade":"Recife"}]',
      defaultOptions,
    );
    expect(r.csv).toBe('nome,idade,cidade\nAna,30,\nBia,,Recife');
    expect(r.records).toBe(2);
  });
  it('usa ponto e vírgula e vírgula decimal', () => {
    const r = jsonToCsv('[{"produto":"Café; forte","preco":12.5}]', {
      ...defaultOptions,
      delimiter: ';',
      decimalComma: true,
    });
    expect(r.csv).toBe('produto;preco\n"Café; forte";12,5');
  });
  it('aceita objeto único e objeto com uma lista', () => {
    expect(jsonToCsv('{"a":1}', defaultOptions).csv).toBe('a\n1');
    expect(jsonToCsv('{"itens":[{"a":1},{"a":2}]}', defaultOptions).csv).toBe(
      'a\n1\n2',
    );
  });
  it('aponta JSON inválido', () => {
    expect(jsonToCsv('[{', defaultOptions).error).toMatch(/JSON inválido/);
  });
  it('omite cabeçalho e coloca tudo entre aspas', () => {
    expect(
      jsonToCsv('[{"a":null,"b":true}]', {
        ...defaultOptions,
        header: false,
        quoteAll: true,
      }).csv,
    ).toBe('"","true"');
  });
});
