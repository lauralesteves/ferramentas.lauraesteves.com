import { describe, expect, it } from 'vitest';
import { compute, type TankInput, validate } from './lib';

const base: TankInput = {
  length: 100,
  width: 40,
  height: 50,
  glassMm: 0,
  gapCm: 0,
  substrateCm: 0,
  water: 'doce',
};

describe('volume de aquário', () => {
  it('volume bruto', () => {
    const r = compute(base);
    expect(r.grossLiters).toBe(200);
    expect(r.waterLiters).toBe(200);
    expect(r.totalKg).toBe(200);
  });

  it('desconta vidro, folga e substrato', () => {
    const r = compute({ ...base, glassMm: 10, gapCm: 3, substrateCm: 5 });
    // interno 98 × 38 × 49; água 98 × 38 × 41
    expect(r.innerLiters).toBeCloseTo((98 * 38 * 49) / 1000);
    expect(r.waterLiters).toBeCloseTo((98 * 38 * 41) / 1000);
    expect(r.substrateKg).toBeCloseTo(((98 * 38 * 5) / 1000) * 1.6);
    const area = 100 * 40 + 2 * 100 * 50 + 2 * 40 * 50;
    expect(r.glassKg).toBeCloseTo((area * 1 * 2.5) / 1000);
  });

  it('água salgada é mais pesada', () => {
    expect(compute({ ...base, water: 'salgada' }).waterKg).toBeCloseTo(205);
  });

  it('valida medidas', () => {
    expect(validate(base)).toBeNull();
    expect(validate({ ...base, length: Number.NaN })).not.toBeNull();
    expect(validate({ ...base, gapCm: 30, substrateCm: 30 })).not.toBeNull();
  });
});
