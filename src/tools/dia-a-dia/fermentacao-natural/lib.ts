export interface SourdoughParams {
  /** Farinha total da receita (inclui a farinha que está no levain). */
  flour: number;
  /** Hidratação total da massa, % sobre a farinha total. */
  hydration: number;
  /** Levain em % da farinha total. */
  levainPct: number;
  /** Hidratação do próprio levain (100 = partes iguais de farinha e água). */
  levainHydration: number;
  salt: number;
}

export interface SourdoughResult {
  flour: number;
  water: number;
  levain: number;
  levainFlour: number;
  levainWater: number;
  addFlour: number;
  addWater: number;
  salt: number;
  total: number;
  warnings: string[];
}

/** Farinha total necessária para chegar a um peso de massa. */
export function flourFromDough(
  dough: number,
  hydration: number,
  salt: number,
): number {
  return (dough * 100) / (100 + hydration + salt);
}

export function calcSourdough(p: SourdoughParams): SourdoughResult | null {
  const values = [p.flour, p.hydration, p.levainPct, p.levainHydration, p.salt];
  if (values.some((v) => !Number.isFinite(v) || v < 0)) return null;
  if (p.flour <= 0) return null;
  const water = (p.flour * p.hydration) / 100;
  const levain = (p.flour * p.levainPct) / 100;
  const levainFlour = levain / (1 + p.levainHydration / 100);
  const levainWater = levain - levainFlour;
  const addFlour = p.flour - levainFlour;
  const addWater = water - levainWater;
  const salt = (p.flour * p.salt) / 100;
  const warnings: string[] = [];
  if (addWater < 0)
    warnings.push(
      'O levain já traz mais água do que a massa precisa: aumente a hidratação ou use menos levain.',
    );
  if (addFlour < 0)
    warnings.push('O levain tem mais farinha do que a receita inteira.');
  if (p.levainPct > 50)
    warnings.push(
      'Mais de 50% de levain fermenta muito rápido e deixa a massa ácida.',
    );
  return {
    flour: p.flour,
    water,
    levain,
    levainFlour,
    levainWater,
    addFlour,
    addWater,
    salt,
    total: p.flour + water + salt,
    warnings,
  };
}
