import { describe, expect, it } from 'vitest';
import { bestLayer, calcPallet } from './lib';

describe('bestLayer', () => {
  it('caixa 40 × 30 no PBR 120 × 100', () => {
    const p = bestLayer(120, 100, 40, 30);
    // A: 3 × 3 = 9; B: 4 × 2 = 8; misto chega a 10
    expect(p.count).toBe(10);
  });

  it('encaixe perfeito', () => {
    expect(bestLayer(120, 80, 40, 30).count).toBe(8);
  });
});

describe('calcPallet', () => {
  const base = {
    palletL: 120,
    palletW: 100,
    palletH: 15,
    maxHeight: 165,
    maxWeight: 1000,
    boxL: 40,
    boxW: 30,
    boxH: 25,
    boxWeight: 10,
  };

  it('limitado pela altura', () => {
    const r = calcPallet(base);
    expect(r?.orientationA).toBe(9);
    expect(r?.orientationB).toBe(8);
    expect(r?.layers).toBe(6);
    expect(r?.total).toBe(60);
    expect(r?.weight).toBe(600);
    expect(r?.limitedBy).toBe('altura');
    expect(r?.loadHeight).toBe(165);
    expect(r?.areaUsage).toBe(100);
  });

  it('limitado pelo peso', () => {
    const r = calcPallet({ ...base, boxWeight: 25 });
    expect(r?.total).toBe(40);
    expect(r?.limitedBy).toBe('peso');
    expect(r?.loadHeight).toBe(15 + 4 * 25);
  });

  it('inválido', () => {
    expect(calcPallet({ ...base, boxH: 0 })).toBeNull();
  });
});
