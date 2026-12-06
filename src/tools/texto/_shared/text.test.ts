import { describe, expect, it } from 'vitest';
import { parseCsv, toCsv } from './csv';
import {
  formatDuration,
  graphemeCount,
  paragraphs,
  sentences,
  stripAccents,
  words,
} from './text';

describe('text', () => {
  it('conta palavras com hífen, apóstrofo e números', () => {
    expect(words('Guarda-chuva d’água custa 10,50 reais.')).toEqual([
      'Guarda-chuva',
      'd’água',
      'custa',
      '10,50',
      'reais',
    ]);
    expect(words('   ')).toEqual([]);
  });

  it('separa frases', () => {
    expect(sentences('Oi. Tudo bem? Sim!  Ótimo…')).toHaveLength(4);
    expect(sentences('Sem ponto final')).toHaveLength(1);
    expect(sentences('...')).toHaveLength(0);
  });

  it('separa parágrafos', () => {
    expect(paragraphs('a\nb\n\n\nc\n  \n d')).toEqual(['a\nb', 'c', 'd']);
  });

  it('conta emoji como um caractere', () => {
    expect(graphemeCount('👍🏽a')).toBe(2);
  });

  it('remove acentos', () => {
    expect(stripAccents('Ação é ótima, pinguim çÇ')).toBe(
      'Acao e otima, pinguim cC',
    );
  });

  it('formata duração', () => {
    expect(formatDuration(0)).toBe('0 s');
    expect(formatDuration(0.5)).toBe('30 s');
    expect(formatDuration(2)).toBe('2 min');
    expect(formatDuration(3.5)).toBe('3 min 30 s');
    expect(formatDuration(75)).toBe('1 h 15 min');
  });
});

describe('csv', () => {
  it('lê aspas, separadores e quebras dentro de células', () => {
    expect(parseCsv('a,b\n"x, y","com ""aspas"""\n\n"multi\nlinha",z')).toEqual(
      [
        ['a', 'b'],
        ['x, y', 'com "aspas"'],
        ['multi\nlinha', 'z'],
      ],
    );
  });

  it('detecta ponto e vírgula e tab', () => {
    expect(parseCsv('a;b;c\n1;2;3')).toEqual([
      ['a', 'b', 'c'],
      ['1', '2', '3'],
    ]);
    expect(parseCsv('a\tb\n1\t2')[1]).toEqual(['1', '2']);
  });

  it('escreve com aspas quando preciso', () => {
    expect(toCsv([['a', 'b,c', 'd"e']])).toBe('a,"b,c","d""e"');
  });
});
