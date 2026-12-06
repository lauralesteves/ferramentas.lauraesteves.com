import { describe, expect, it } from 'vitest';
import { dedupe } from './lib';

describe('dedupe', () => {
  it('remove repetidas mantendo a primeira', () => {
    const r = dedupe('maçã\nbanana\nmaçã\n\nbanana\nuva');
    expect(r.lines).toEqual(['maçã', 'banana', 'uva']);
    expect(r.total).toBe(6);
    expect(r.removed).toBe(3);
    expect(r.duplicates).toEqual([
      { line: 'maçã', count: 2 },
      { line: 'banana', count: 2 },
    ]);
  });

  it('ignora caixa, acentos e espaços', () => {
    expect(
      dedupe('Maçã\n  maca ', { ignoreCase: true, ignoreAccents: true }).lines,
    ).toEqual(['Maçã']);
    expect(dedupe('Maçã\nmaçã').lines).toHaveLength(2);
    expect(dedupe('a \na', { trim: false }).lines).toEqual(['a ', 'a']);
  });

  it('pode manter a última ocorrência', () => {
    expect(dedupe('a\nb\na', { keep: 'last' }).lines).toEqual(['b', 'a']);
  });

  it('mantém vazias quando pedido', () => {
    expect(dedupe('a\n\n\nb', { removeEmpty: false }).lines).toEqual([
      'a',
      '',
      'b',
    ]);
  });

  it('ordena em pt-BR com números naturais', () => {
    expect(
      dedupe('item 10\nÁgua\nitem 2\nabacate', { sort: 'asc' }).lines,
    ).toEqual(['abacate', 'Água', 'item 2', 'item 10']);
    expect(dedupe('b\na\nc', { sort: 'desc' }).lines).toEqual(['c', 'b', 'a']);
    expect(dedupe('ccc\na\nbb', { sort: 'length' }).lines).toEqual([
      'a',
      'bb',
      'ccc',
    ]);
  });
});
