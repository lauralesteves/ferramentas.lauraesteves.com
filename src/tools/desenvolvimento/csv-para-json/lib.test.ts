import { describe, expect, it } from 'vitest';
import { csvToJson, defaultOptions, inferValue, uniqueHeaders } from './lib';

const parse = (csv: string, opts = {}) =>
  JSON.parse(csvToJson(csv, { ...defaultOptions, ...opts }).json);

describe('inferValue', () => {
  it('detecta tipos e preserva zeros à esquerda', () => {
    expect(inferValue('42', false)).toBe(42);
    expect(inferValue('-1.5e3', false)).toBe(-1500);
    expect(inferValue('01310-100', false)).toBe('01310-100');
    expect(inferValue('007', false)).toBe('007');
    expect(inferValue('TRUE', false)).toBe(true);
    expect(inferValue('', false)).toBeNull();
    expect(inferValue('12345678901234567890', false)).toBe(
      '12345678901234567890',
    );
  });
  it('lê números brasileiros', () => {
    expect(inferValue('1.234,56', true)).toBe(1234.56);
    expect(inferValue('12,5', true)).toBe(12.5);
    expect(inferValue('1.5', true)).toBe('1.5');
  });
});

describe('uniqueHeaders', () => {
  it('renomeia repetidos e vazios', () => {
    expect(uniqueHeaders(['a', 'a', '', 'b'])).toEqual([
      'a',
      'a_2',
      'coluna_3',
      'b',
    ]);
  });
});

describe('csvToJson', () => {
  it('detecta ; e converte em objetos', () => {
    const r = csvToJson('nome;preço\nCafé;12,50\n', {
      ...defaultOptions,
      brazilianNumbers: true,
    });
    expect(r.delimiter).toBe(';');
    expect(JSON.parse(r.json)).toEqual([{ nome: 'Café', preço: 12.5 }]);
  });
  it('recria objetos aninhados', () => {
    expect(parse('id,end.cidade,end.uf\n1,Recife,PE', { nest: true })).toEqual([
      { id: 1, end: { cidade: 'Recife', uf: 'PE' } },
    ]);
  });
  it('gera listas de listas e mantém texto', () => {
    expect(parse('a,b\n1,2', { shape: 'arrays', inferTypes: false })).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
  });
  it('sem cabeçalho', () => {
    expect(parse('1,2\n3,4', { header: false })).toEqual([
      [1, 2],
      [3, 4],
    ]);
  });
  it('lida com campos com quebra de linha', () => {
    expect(parse('a,b\n"x\ny",2')).toEqual([{ a: 'x\ny', b: 2 }]);
  });
});
