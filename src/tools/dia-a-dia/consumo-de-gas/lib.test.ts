import { describe, expect, it } from 'vitest';
import { gasUsage } from './lib';

describe('gasUsage', () => {
  it('P13 com duas bocas e forno', () => {
    const r = gasUsage(
      [
        { name: 'Boca', rate: 0.2, hours: 1 },
        { name: 'Boca', rate: 0.2, hours: 0.5 },
        { name: 'Forno', rate: 0.3, hours: 1 / 3 },
      ],
      13,
      130,
    );
    expect(r?.daily).toBeCloseTo(0.4);
    expect(r?.days).toBeCloseTo(32.5);
    expect(r?.monthly).toBeCloseTo(12);
    expect(r?.costPerKg).toBe(10);
    expect(r?.costPerMonth).toBeCloseTo(120);
  });

  it('sem uso ou sem botijão', () => {
    expect(gasUsage([{ name: 'x', rate: 0.2, hours: 0 }], 13, 100)).toBeNull();
    expect(gasUsage([{ name: 'x', rate: 0.2, hours: 1 }], 0, 100)).toBeNull();
  });

  it('sem preço o custo fica indefinido', () => {
    expect(
      gasUsage([{ name: 'x', rate: 0.2, hours: 1 }], 13, 0)?.costPerMonth,
    ).toBeNaN();
  });
});
