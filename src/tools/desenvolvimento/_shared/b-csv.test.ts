import { describe, expect, it } from 'vitest';
import { detectDelimiter, parseCsv, quoteField, stringifyCsv } from './b-csv';

describe('parseCsv', () => {
  it('lê linhas simples', () => {
    expect(parseCsv('a,b\n1,2', ',').rows).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
  });

  it('respeita aspas, aspas escapadas e quebras de linha', () => {
    const csv = 'nome;obs\r\n"Silva; Ana";"disse ""oi""\nem duas linhas"\r\n';
    expect(parseCsv(csv, ';').rows).toEqual([
      ['nome', 'obs'],
      ['Silva; Ana', 'disse "oi"\nem duas linhas'],
    ]);
  });

  it('remove BOM e linhas vazias, mantém campos vazios', () => {
    expect(parseCsv('﻿a,b\n\n1,\n', ',').rows).toEqual([
      ['a', 'b'],
      ['1', ''],
    ]);
  });

  it('acusa aspas sem fechar', () => {
    const result = parseCsv('a,b\n1,"abc\n2,3', ',');
    expect(result.error).toContain('linha 2');
  });
});

describe('detectDelimiter', () => {
  it('detecta ponto e vírgula com vírgula decimal', () => {
    expect(detectDelimiter('nome;preço\nCafé;12,50\nPão;0,75\n')).toBe(';');
  });
  it('detecta vírgula', () => {
    expect(detectDelimiter('a,b,c\n1,2,3\n')).toBe(',');
  });
  it('detecta tabulação', () => {
    expect(detectDelimiter('a\tb\n1\t2')).toBe('\t');
  });
  it('ignora delimitadores dentro de aspas', () => {
    expect(detectDelimiter('"a;b;c",d\n"x;y;z",w\n')).toBe(',');
  });
});

describe('stringifyCsv', () => {
  it('coloca aspas só quando precisa', () => {
    expect(quoteField('a;b', ';')).toBe('"a;b"');
    expect(quoteField('a;b', ',')).toBe('a;b');
    expect(quoteField('diz "oi"', ',')).toBe('"diz ""oi"""');
  });
  it('faz ida e volta', () => {
    const rows = [
      ['a', 'b'],
      ['x\ny', 'z,"w"'],
    ];
    const csv = stringifyCsv(rows, { delimiter: ',' });
    expect(parseCsv(csv, ',').rows).toEqual(rows);
  });
});
