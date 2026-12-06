import { describe, expect, it } from 'vitest';
import {
  buildLines,
  csvAmount,
  findAmounts,
  guessYear,
  type Line,
  matchDate,
  parseAmountInput,
  parseTransactions,
  type TextPiece,
  transactionsToCsv,
} from './lib';

const piece = (page: number, x: number, y: number, str: string): TextPiece => ({
  page,
  x,
  y,
  width: str.length * 5,
  height: 10,
  str,
});

const line = (text: string, page = 1): Line => ({
  page,
  y: 0,
  cells: [{ x: 0, text }],
  text,
});

const opts = {
  year: 2024,
  inheritDate: true,
  skipBalanceLines: true,
  lastIsBalance: true,
};

describe('buildLines', () => {
  it('agrupa por Y, ordena por X e separa colunas', () => {
    const lines = buildLines([
      piece(1, 300, 700.5, '1.000,00'),
      piece(1, 10, 700, '05/03'),
      piece(1, 60, 701, 'PIX'),
      piece(1, 77, 701, 'RECEBIDO'),
      piece(1, 10, 680, '06/03'),
      piece(2, 10, 700, 'pagina 2'),
    ]);
    expect(lines).toHaveLength(3);
    expect(lines[0].cells.map((c) => c.text)).toEqual([
      '05/03',
      'PIX RECEBIDO',
      '1.000,00',
    ]);
    expect(lines[1].text).toBe('06/03');
    expect(lines[2].page).toBe(2);
  });
});

describe('matchDate', () => {
  it('lê dd/mm, dd/mm/aaaa e mês abreviado', () => {
    expect(matchDate('05/03 PIX')).toMatchObject({
      day: 5,
      month: 3,
      year: null,
    });
    expect(matchDate('05/03/24 X')).toMatchObject({ year: 2024 });
    expect(matchDate('5 fev 2023 X')).toMatchObject({
      day: 5,
      month: 2,
      year: 2023,
    });
    expect(matchDate('1.234,56')).toBeNull();
    expect(matchDate('32/01')).toBeNull();
  });
});

describe('findAmounts', () => {
  it('reconhece sinais e D/C', () => {
    const values = (t: string) => findAmounts(t).map((a) => a.value);
    expect(values('PIX 1.234,56')).toEqual([1234.56]);
    expect(values('Compra -10,00 990,00')).toEqual([-10, 990]);
    expect(values('Tarifa 10,00- ')).toEqual([-10]);
    expect(values('Tarifa 10,00 D')).toEqual([-10]);
    expect(values('Salário 5.000,00 C')).toEqual([5000]);
    expect(values('(7,50)')).toEqual([-7.5]);
    expect(values('R$ -3,20')).toEqual([-3.2]);
    expect(values('10,00 - PIX')).toEqual([10]);
    expect(values('ag 1234 conta 56789-0')).toEqual([]);
  });
});

describe('parseTransactions', () => {
  it('lê data, descrição, valor e saldo', () => {
    const tx = parseTransactions(
      [
        line('Extrato de março de 2024'),
        line('01/03 SALDO ANTERIOR 1.000,00'),
        line('05/03 PIX RECEBIDO 200,00 1.200,00'),
        line('JOAO DA SILVA'),
        line('COMPRA CARTAO -50,00 1.150,00'),
        line('06/03/2024 TARIFA 10,00 D'),
      ],
      opts,
    );
    expect(tx).toHaveLength(3);
    expect(tx[0]).toMatchObject({
      date: '05/03/2024',
      description: 'PIX RECEBIDO JOAO DA SILVA',
      amount: 200,
      balance: 1200,
    });
    expect(tx[1]).toMatchObject({ date: '05/03/2024', amount: -50 });
    expect(tx[2]).toMatchObject({
      date: '06/03/2024',
      amount: -10,
      balance: null,
    });
  });

  it('respeita as opções', () => {
    const lines = [line('05/03 A 1,00 2,00'), line('B 3,00')];
    const tx = parseTransactions(lines, {
      ...opts,
      inheritDate: false,
      lastIsBalance: false,
    });
    expect(tx).toHaveLength(1);
    expect(tx[0]).toMatchObject({ amount: 1, balance: null });
  });
});

describe('guessYear', () => {
  it('usa o ano mais frequente', () => {
    expect(
      guessYear([line('Período 01/2023 a 03/2023'), line('2022')], 2000),
    ).toBe(2023);
    expect(guessYear([line('nada')], 2000)).toBe(2000);
  });
});

describe('CSV', () => {
  it('gera ponto e vírgula e vírgula decimal', () => {
    const csv = transactionsToCsv(
      [
        {
          id: 'a',
          date: '05/03/2024',
          description: 'PIX; "X"',
          amount: -1234.5,
          balance: 10,
          page: 1,
        },
      ],
      true,
    );
    expect(csv).toBe(
      'Data;Descrição;Valor;Saldo\r\n05/03/2024;"PIX; ""X""";-1234,50;10,00',
    );
    expect(csvAmount(null)).toBe('');
  });

  it('lê valores digitados', () => {
    expect(parseAmountInput('1.234,56')).toBe(1234.56);
    expect(parseAmountInput('-10')).toBe(-10);
    expect(parseAmountInput('abc')).toBeNaN();
  });
});
