import { describe, expect, it } from 'vitest';
import { codeFrame, parseJson, positionAt, stringifyJson } from './a-json';

const err = (text: string) => {
  const r = parseJson(text);
  if (r.ok) throw new Error('esperava erro');
  return r.error;
};

describe('parseJson', () => {
  it('aceita JSON válido e coleta estatísticas', () => {
    const r = parseJson('{"a": [1, 2, {"b": null}], "c": "x"}');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value).toEqual({ a: [1, 2, { b: null }], c: 'x' });
    expect(r.stats.rootType).toBe('objeto');
    expect(r.stats.keys).toBe(3);
    expect(r.stats.depth).toBe(4);
    expect(r.warnings).toEqual([]);
  });

  it('aceita valores primitivos e BOM', () => {
    expect(parseJson('42').ok).toBe(true);
    expect(parseJson('﻿"oi"').ok).toBe(true);
    expect(parseJson(' -1.5e+3 ').ok).toBe(true);
  });

  it('aponta vírgula sobrando com linha e coluna', () => {
    const e = err('{\n  "a": 1,\n}');
    expect(e.line).toBe(3);
    expect(e.column).toBe(1);
    expect(e.message).toMatch(/Vírgula sobrando/);
  });

  it('detecta aspas simples, chaves sem aspas e comentários', () => {
    expect(err("{'a': 1}").message).toMatch(/aspas simples/);
    expect(err('{a: 1}').message).toMatch(/entre aspas duplas/);
    expect(err('{"a": 1 // x\n}').message).toMatch(/Comentários/);
  });

  it('detecta fim inesperado, conteúdo extra e números ruins', () => {
    expect(err('[1, 2').message).toMatch(/Fim inesperado/);
    expect(err('{} {}').message).toMatch(/Conteúdo extra/);
    expect(err('[01]').message).toMatch(/Número inválido/);
    expect(err('[undefined]').message).toMatch(/undefined não existe/);
    expect(err('').message).toMatch(/vazio/);
    expect(err('"abc').message).toMatch(/sem aspas de fechamento/);
    expect(err('"a\\x"').message).toMatch(/Escape inválido/);
  });

  it('avisa sobre chaves repetidas', () => {
    const r = parseJson('{"a": 1,\n "a": 2}');
    expect(r.ok && r.warnings[0]).toMatchObject({ line: 2, column: 2 });
  });
});

describe('utilitários', () => {
  it('positionAt conta a partir de 1', () => {
    expect(positionAt('ab\ncd', 4)).toEqual({ offset: 4, line: 2, column: 2 });
  });

  it('codeFrame marca a coluna', () => {
    const frame = codeFrame('a\nbcd\ne', 2, 3);
    expect(frame).toContain('> 2 | bcd');
    expect(frame).toContain('  |   ^');
  });

  it('stringifyJson indenta, minifica e ordena', () => {
    const v = { b: 1, a: { d: 2, c: 3 } };
    expect(stringifyJson(v, 'min')).toBe('{"b":1,"a":{"d":2,"c":3}}');
    expect(stringifyJson(v, 'min', true)).toBe('{"a":{"c":3,"d":2},"b":1}');
    expect(stringifyJson([1], 'tab')).toBe('[\n\t1\n]');
    expect(stringifyJson([1], '4')).toBe('[\n    1\n]');
  });
});
