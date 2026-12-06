import { describe, expect, it } from 'vitest';
import { describeCron } from './describe';
import {
  builderToField,
  FIELDS,
  fieldToBuilder,
  nextRuns,
  normalizeCron,
  parseCron,
} from './lib';

const runs = (expr: string, from: string, n = 5) =>
  nextRuns(parseCron(expr), new Date(from), n, true).map((d) =>
    d.toISOString(),
  );

describe('parseCron', () => {
  it('expande listas, intervalos, passos e nomes', () => {
    const c = parseCron('*/15 9-17 1,15 JAN-MAR mon-fri');
    expect([...c.minute.values]).toEqual([0, 15, 30, 45]);
    expect(c.hour.values.size).toBe(9);
    expect([...c.dom.values]).toEqual([1, 15]);
    expect([...c.month.values]).toEqual([1, 2, 3]);
    expect([...c.dow.values]).toEqual([1, 2, 3, 4, 5]);
    expect([...parseCron('0 0 * * 7').dow.values]).toEqual([0]);
    expect([...parseCron('0 0 * * 5-7').dow.values].sort()).toEqual([0, 5, 6]);
  });

  it('aceita macros', () => {
    expect(normalizeCron('@daily')).toBe('0 0 * * *');
    expect(() => parseCron('@weekly')).not.toThrow();
  });

  it('explica erros', () => {
    expect(() => parseCron('* * *')).toThrow(/5 campos/);
    expect(() => parseCron('0 * * * * *')).toThrow(/sem segundos/);
    expect(() => parseCron('60 * * * *')).toThrow(/Minuto: 60 está fora/);
    expect(() => parseCron('*/0 * * * *')).toThrow(/passo/);
    expect(() => parseCron('5-1 * * * *')).toThrow(/invertido/);
    expect(() => parseCron('@reboot')).toThrow(/Atalho/);
  });
});

describe('nextRuns', () => {
  it('calcula as próximas execuções em UTC', () => {
    expect(runs('30 9 * * 1-5', '2024-12-06T10:00:00Z', 3)).toEqual([
      '2024-12-09T09:30:00.000Z',
      '2024-12-10T09:30:00.000Z',
      '2024-12-11T09:30:00.000Z',
    ]);
    expect(runs('*/20 * * * *', '2024-12-06T10:05:00Z', 2)).toEqual([
      '2024-12-06T10:20:00.000Z',
      '2024-12-06T10:40:00.000Z',
    ]);
  });

  it('usa OU quando dia do mês e da semana são restritos', () => {
    // Dia 13 ou sexta-feira.
    expect(runs('0 0 13 * 5', '2024-12-01T00:00:00Z', 3)).toEqual([
      '2024-12-06T00:00:00.000Z',
      '2024-12-13T00:00:00.000Z',
      '2024-12-20T00:00:00.000Z',
    ]);
  });

  it('acha 29 de fevereiro', () => {
    expect(runs('0 0 29 2 *', '2024-03-01T00:00:00Z', 1)).toEqual([
      '2028-02-29T00:00:00.000Z',
    ]);
  });

  it('não repete o instante de partida', () => {
    expect(runs('0 10 * * *', '2024-12-06T10:00:00Z', 1)).toEqual([
      '2024-12-07T10:00:00.000Z',
    ]);
  });
});

describe('construtor', () => {
  const minute = FIELDS[0];
  it('ida e volta', () => {
    for (const text of ['*', '*/5', '1-5', '0,15,30']) {
      expect(builderToField(fieldToBuilder(text, minute))).toBe(text);
    }
    expect(fieldToBuilder('1-10/2', minute).mode).toBe('personalizado');
    expect(builderToField(fieldToBuilder('1-10/2', minute))).toBe('1-10/2');
  });
});

describe('describeCron', () => {
  it('descreve em português', () => {
    expect(describeCron('0 9 * * 1-5')).toMatch(/09:00/);
    expect(describeCron('0 9 * * 1-5').toLowerCase()).toMatch(/segunda-feira/);
  });
});
