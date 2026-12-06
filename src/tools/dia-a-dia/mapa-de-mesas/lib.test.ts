import { describe, expect, it } from 'vitest';
import {
  distribute,
  fromJson,
  makeTables,
  moveGuest,
  parseGuests,
  toCsv,
} from './lib';

describe('parseGuests', () => {
  it('lê avulsos, grupos nomeados e grupos sem nome', () => {
    const g = parseGuests(
      'Ana\nFamília Silva: João, Maria, Pedro\n\nLuiza, Caio',
    );
    expect(g.map((x) => x.name)).toEqual([
      'Ana',
      'João',
      'Maria',
      'Pedro',
      'Luiza',
      'Caio',
    ]);
    expect(g[0].group).toBe('');
    expect(g[1].group).toBe('Família Silva');
    expect(g[4].group).toBe(g[5].group);
    expect(g[4].group).not.toBe('');
  });
});

describe('distribute', () => {
  it('mantém grupos juntos e equilibra', () => {
    const guests = parseGuests(
      'Família Silva: A, B, C, D\nFamília Souza: E, F, G\nH\nI',
    );
    const r = distribute(guests, makeTables(2, 5));
    expect(r.unseated).toEqual([]);
    const silva = r.tables.find((t) => t.guests.includes('g1'));
    expect(
      ['g1', 'g2', 'g3', 'g4'].every((id) => silva?.guests.includes(id)),
    ).toBe(true);
    const souza = r.tables.find((t) => t.guests.includes('g5'));
    expect(['g5', 'g6', 'g7'].every((id) => souza?.guests.includes(id))).toBe(
      true,
    );
    expect(r.tables.map((t) => t.guests.length).sort()).toEqual([4, 5]);
  });

  it('divide grupo maior que a mesa e lista quem sobrou', () => {
    const guests = parseGuests('Turma: A, B, C, D, E, F, G');
    const r = distribute(guests, makeTables(2, 3));
    expect(r.splitGroups).toEqual(['Turma']);
    expect(r.unseated.length).toBe(1);
  });
});

describe('moveGuest, CSV e JSON', () => {
  it('move e exporta', () => {
    const guests = parseGuests('Ana\nBia');
    let tables = distribute(guests, makeTables(2, 2)).tables;
    tables = moveGuest(tables, 'g1', 't2');
    tables = moveGuest(tables, 'g2', null);
    const csv = toCsv({ guests, tables });
    expect(csv).toContain('Mesa 2;1;Ana;');
    expect(csv).toContain('Sem mesa;;Bia;');
  });

  it('importa JSON válido e rejeita lixo', () => {
    const guests = parseGuests('Ana');
    const tables = makeTables(1, 4);
    tables[0].guests = ['g1', 'x'];
    const back = fromJson(JSON.stringify({ guests, tables }));
    expect(back?.tables[0].guests).toEqual(['g1']);
    expect(fromJson('nada')).toBeNull();
    expect(fromJson('{}')).toBeNull();
  });
});
