import { describe, expect, it } from 'vitest';
import {
  buildTable,
  decodeText,
  detectColumnType,
  detectDelimiter,
  detectHeader,
  filterRows,
  parseCsv,
  parseDate,
  parseLocaleNumber,
  sortIndices,
  toCsv,
} from './lib';

describe('detectDelimiter', () => {
  it('reconhece vírgula, ponto e vírgula e tab', () => {
    expect(detectDelimiter('a,b,c\n1,2,3\n')).toBe(',');
    expect(detectDelimiter('nome;valor\nAna;1,50\nBia;2,75\n')).toBe(';');
    expect(detectDelimiter('a\tb\n1\t2\n')).toBe('\t');
  });

  it('ignora delimitadores dentro de aspas', () => {
    expect(detectDelimiter('"a;b";c,d\n"x;y";z,w\n')).toBe(',');
  });
});

describe('parseCsv', () => {
  it('trata aspas, aspas escapadas, quebras e CRLF', () => {
    const text =
      '﻿nome,obs\r\n"Silva, Ana","disse ""oi""\nem duas linhas"\r\nBia,\r\n\r\n';
    expect(parseCsv(text, ',')).toEqual([
      ['nome', 'obs'],
      ['Silva, Ana', 'disse "oi"\nem duas linhas'],
      ['Bia', ''],
    ]);
  });
});

describe('parseLocaleNumber', () => {
  it('lê formato brasileiro', () => {
    expect(parseLocaleNumber('1.234,56')).toBe(1234.56);
    expect(parseLocaleNumber('R$ -10,00')).toBe(-10);
    expect(parseLocaleNumber('(5,5)')).toBe(-5.5);
    expect(parseLocaleNumber('12%')).toBe(12);
    expect(parseLocaleNumber('1.234')).toBe(1234);
    expect(parseLocaleNumber('1.234.567')).toBe(1234567);
  });

  it('lê ponto decimal quando o arquivo não usa vírgula decimal', () => {
    expect(parseLocaleNumber('1,234.5', false)).toBe(1234.5);
    expect(parseLocaleNumber('3.14', false)).toBe(3.14);
    expect(parseLocaleNumber('1,234', false)).toBe(1234);
  });

  it('recusa texto', () => {
    expect(parseLocaleNumber('abc')).toBeNaN();
    expect(parseLocaleNumber('12a')).toBeNaN();
    expect(parseLocaleNumber('')).toBeNaN();
  });
});

describe('parseDate', () => {
  it('lê dd/mm/aaaa e ISO', () => {
    expect(parseDate('05/03/2024')).toBe(Date.UTC(2024, 2, 5));
    expect(parseDate('2024-03-05')).toBe(Date.UTC(2024, 2, 5));
    expect(parseDate('31/13/2024')).toBeNaN();
  });
});

describe('tipos e cabeçalho', () => {
  it('detecta colunas numéricas e de data', () => {
    expect(detectColumnType(['1,5', '2', '', '3.000,00'], true)).toBe('numero');
    expect(detectColumnType(['01/01/2024', '02/02/2024'], true)).toBe('data');
    expect(detectColumnType(['a', '1'], true)).toBe('texto');
  });

  it('detecta cabeçalho', () => {
    expect(
      detectHeader(
        [
          ['nome', 'valor'],
          ['Ana', '10'],
        ],
        true,
      ),
    ).toBe(true);
    expect(
      detectHeader(
        [
          ['1', '2'],
          ['3', '4'],
        ],
        true,
      ),
    ).toBe(false);
  });
});

describe('buildTable, filtro e ordenação', () => {
  const table = buildTable(
    [
      ['Nome', 'Valor', 'Data'],
      ['Álvaro', '1.000,00', '10/01/2024'],
      ['bia', '9,50', '02/01/2024'],
      ['Caio', '', '05/01/2024'],
      ['Davi', '-3', '01/12/2023'],
      ['Eva'],
    ],
    true,
    true,
  );

  it('completa colunas e detecta tipos', () => {
    expect(table.headers).toEqual(['Nome', 'Valor', 'Data']);
    expect(table.rows[4]).toEqual(['Eva', '', '']);
    expect(table.types).toEqual(['texto', 'numero', 'data']);
  });

  it('busca sem acento e sem maiúsculas', () => {
    expect(filterRows(table.rows, 'alvaro', null)).toEqual([0]);
    expect(filterRows(table.rows, 'BIA', 0)).toEqual([1]);
    expect(filterRows(table.rows, '', null)).toHaveLength(5);
  });

  it('ordena números e datas com vazios no fim', () => {
    const all = [0, 1, 2, 3, 4];
    expect(sortIndices(all, table.rows, 1, 'numero', 'asc', true)).toEqual([
      3, 1, 0, 2, 4,
    ]);
    expect(sortIndices(all, table.rows, 1, 'numero', 'desc', true)).toEqual([
      0, 1, 3, 2, 4,
    ]);
    expect(sortIndices(all, table.rows, 2, 'data', 'asc', true)).toEqual([
      3, 1, 2, 0, 4,
    ]);
    expect(sortIndices(all, table.rows, 0, 'texto', 'asc', true)).toEqual([
      0, 1, 2, 3, 4,
    ]);
  });
});

describe('toCsv e decodeText', () => {
  it('escapa só quando precisa', () => {
    expect(
      toCsv(
        [
          ['a;b', 'c'],
          ['"x"', 'y'],
        ],
        ';',
      ),
    ).toBe('"a;b";c\r\n"""x""";y');
  });

  it('cai para Windows-1252 quando não é UTF-8', () => {
    const latin = new Uint8Array([0x61, 0xe7, 0xe3, 0x6f]); // "ação" sem o a inicial
    expect(decodeText(latin)).toEqual({
      text: 'ação',
      encoding: 'windows-1252',
    });
    const utf8 = new TextEncoder().encode('ação');
    expect(decodeText(utf8).encoding).toBe('utf-8');
  });
});

describe('detectDecimalComma', () => {
  it('compara vírgulas e pontos decimais', async () => {
    const { detectDecimalComma } = await import('./lib');
    expect(detectDecimalComma([['1,50', '2,75']])).toBe(true);
    expect(detectDecimalComma([['1.50', '2.75', '3,5']])).toBe(false);
    expect(detectDecimalComma([['a']])).toBe(true);
  });
});
