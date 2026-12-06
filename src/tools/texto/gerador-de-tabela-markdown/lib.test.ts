import { describe, expect, it } from 'vitest';
import { importTable, parseMarkdownTable, toMarkdownTable } from './lib';

describe('toMarkdownTable', () => {
  it('gera tabela alinhada', () => {
    const md = toMarkdownTable(
      [
        ['Item', 'Preço'],
        ['Café', 'R$ 5,00'],
      ],
      ['left', 'right'],
    );
    expect(md).toBe(
      '| Item |   Preço |\n| :--- | ------: |\n| Café | R$ 5,00 |',
    );
  });

  it('modo compacto, pipes escapados e linhas incompletas', () => {
    const md = toMarkdownTable(
      [['a', 'b'], ['x|y'], ['multi\nlinha', 'c']],
      ['center'],
      false,
    );
    expect(md).toBe(
      '| a | b |\n| :-: | --- |\n| x\\|y |  |\n| multi<br>linha | c |',
    );
  });
});

describe('import', () => {
  it('lê Markdown de volta', () => {
    const parsed = parseMarkdownTable('| a | b \\| c |\n|:-|-:|\n| 1 | 2 |');
    expect(parsed).toEqual({
      rows: [
        ['a', 'b | c'],
        ['1', '2'],
      ],
      aligns: ['left', 'right'],
    });
  });

  it('lê CSV e TSV', () => {
    expect(importTable('nome;idade\nAna;30')?.rows).toEqual([
      ['nome', 'idade'],
      ['Ana', '30'],
    ]);
    expect(importTable('a\tb\n1')?.rows).toEqual([
      ['a', 'b'],
      ['1', ''],
    ]);
    expect(importTable('  ')).toBeNull();
  });

  it('ida e volta', () => {
    const rows = [
      ['x', 'y|z'],
      ['1', '2'],
    ];
    expect(parseMarkdownTable(toMarkdownTable(rows))?.rows).toEqual(rows);
  });
});
