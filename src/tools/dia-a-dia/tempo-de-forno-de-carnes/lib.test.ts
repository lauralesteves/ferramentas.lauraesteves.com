import { describe, expect, it } from 'vitest';
import { MEATS, nextOccurrence, roast, schedule, timeFactor } from './lib';

const meat = (id: string) => {
  const m = MEATS.find((x) => x.id === id);
  if (!m) throw new Error(id);
  return m;
};

describe('tempo de forno', () => {
  it('na referência o fator é 1', () => {
    for (const m of MEATS) {
      const ref = m.doneness.find((d) => d.id === m.refDoneness);
      expect(ref).toBeDefined();
      expect(timeFactor(m, m.refOven, ref?.internal ?? 0)).toBeCloseTo(1);
      expect(m.refOven).toBeGreaterThanOrEqual(m.ovenRange[0]);
      expect(m.refOven).toBeLessThanOrEqual(m.ovenRange[1]);
    }
  });

  it('peru de 5 kg a 165 °C: 2 h 30 a 3 h 10', () => {
    const r = roast(meat('peru'), 5, 165, 'seguro');
    expect(r?.cook).toEqual([150, 190]);
  });

  it('ponto mais passado e forno mais baixo levam mais tempo', () => {
    const p = meat('picanha');
    const mal = roast(p, 1.2, 220, 'mal');
    const bem = roast(p, 1.2, 220, 'bem');
    const frio = roast(p, 1.2, 180, 'ao-ponto-mal');
    expect(mal && bem && mal.cook[1] < bem.cook[1]).toBe(true);
    expect(frio && frio.cook[0] > 1.2 * 28).toBe(true);
  });

  it('respeita o tempo mínimo', () => {
    expect(roast(meat('frango'), 0.5, 200, 'seguro')?.cook).toEqual([45, 45]);
  });

  it('forno baixo demais é inválido', () => {
    expect(roast(meat('costela'), 3, 100, 'macia')).toBeNull();
  });

  it('monta a linha do tempo', () => {
    const r = {
      cook: [100, 120] as [number, number],
      rest: [10, 20] as [number, number],
      factor: 1,
    };
    const serve = new Date(2026, 11, 24, 21, 0);
    const s = schedule(r, serve);
    expect(s.outOfOven.getHours()).toBe(20);
    expect(s.outOfOven.getMinutes()).toBe(40);
    expect(s.intoOven.getHours()).toBe(18);
    expect(s.intoOven.getMinutes()).toBe(40);
    expect(s.preheat.getMinutes()).toBe(25);
    expect(s.checkFrom.getHours()).toBe(20);
    expect(s.checkFrom.getMinutes()).toBe(20);
  });

  it('próxima ocorrência do horário', () => {
    const now = new Date(2026, 0, 1, 22, 0);
    expect(nextOccurrence(21 * 60, now).getDate()).toBe(2);
    expect(nextOccurrence(23 * 60, now).getDate()).toBe(1);
  });
});
