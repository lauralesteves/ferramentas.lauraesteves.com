export type Yeast = 'fresco' | 'instantaneo' | 'ativo' | 'natural';

/**
 * Quantos gramas de cada fermento equivalem a 1 g de fermento fresco.
 * Fresco ≈ 3 × seco instantâneo; fresco ≈ 2,5 × seco ativo.
 * Fermento natural (levain 100%): regra prática ≈ 20 × o seco instantâneo,
 * ou seja ≈ 6,7 × o fresco. Varia muito com a força do levain.
 */
export const PER_FRESH: Record<Yeast, number> = {
  fresco: 1,
  instantaneo: 1 / 3,
  ativo: 1 / 2.5,
  natural: 20 / 3,
};

export const LABELS: Record<Yeast, string> = {
  fresco: 'Fermento fresco',
  instantaneo: 'Seco instantâneo',
  ativo: 'Seco ativo',
  natural: 'Fermento natural (levain 100%)',
};

export function convertYeast(
  amount: number,
  from: Yeast,
): Record<Yeast, number> | null {
  if (!Number.isFinite(amount) || amount <= 0) return null;
  const fresh = amount / PER_FRESH[from];
  return {
    fresco: fresh,
    instantaneo: fresh * PER_FRESH.instantaneo,
    ativo: fresh * PER_FRESH.ativo,
    natural: fresh * PER_FRESH.natural,
  };
}

/**
 * Ao trocar fermento comercial por levain 100%, metade do peso do levain é
 * farinha e metade é água: tire isso da receita.
 */
export function levainAdjust(levain: number): { flour: number; water: number } {
  return { flour: levain / 2, water: levain / 2 };
}
