export type Kind =
  | 'farinha'
  | 'agua'
  | 'leite'
  | 'ovo'
  | 'manteiga'
  | 'levain'
  | 'sal'
  | 'fermento'
  | 'outro';

/** Frações aproximadas de farinha e de água em cada tipo de ingrediente. */
export const KINDS: Record<
  Kind,
  { label: string; flour: number; water: number }
> = {
  farinha: { label: 'Farinha', flour: 1, water: 0 },
  agua: { label: 'Água', flour: 0, water: 1 },
  leite: { label: 'Leite (~87% água)', flour: 0, water: 0.87 },
  ovo: { label: 'Ovo (~75% água)', flour: 0, water: 0.75 },
  manteiga: { label: 'Manteiga (~16% água)', flour: 0, water: 0.16 },
  levain: { label: 'Levain 100%', flour: 0.5, water: 0.5 },
  sal: { label: 'Sal', flour: 0, water: 0 },
  fermento: { label: 'Fermento', flour: 0, water: 0 },
  outro: { label: 'Outro', flour: 0, water: 0 },
};

export interface Row {
  name: string;
  kind: Kind;
  /** Peso em g (modo pesos) ou % de padeiro (modo porcentagens). */
  value: number;
}

export interface WeightsResult {
  flour: number;
  water: number;
  total: number;
  hydration: number;
  /** % de padeiro de cada linha, sobre a farinha total. */
  percents: number[];
}

/** Pesos → porcentagens de padeiro. */
export function fromWeights(rows: Row[]): WeightsResult | null {
  const valid = rows.map((r) =>
    Number.isFinite(r.value) && r.value > 0 ? r.value : 0,
  );
  const flour = rows.reduce((s, r, i) => s + valid[i] * KINDS[r.kind].flour, 0);
  if (flour <= 0) return null;
  const water = rows.reduce((s, r, i) => s + valid[i] * KINDS[r.kind].water, 0);
  const total = valid.reduce((s, v) => s + v, 0);
  return {
    flour,
    water,
    total,
    hydration: (water / flour) * 100,
    percents: valid.map((v) => (v / flour) * 100),
  };
}

export interface PercentResult {
  flour: number;
  water: number;
  hydration: number;
  weights: number[];
  /** Soma das porcentagens (fórmula completa). */
  totalPercent: number;
}

/**
 * Porcentagens → pesos a partir do peso total. As porcentagens são sobre a
 * farinha "efetiva" (soma das linhas que contêm farinha = 100%).
 */
export function fromPercents(rows: Row[], total: number): PercentResult | null {
  if (!Number.isFinite(total) || total <= 0) return null;
  const pct = rows.map((r) =>
    Number.isFinite(r.value) && r.value > 0 ? r.value : 0,
  );
  const totalPercent = pct.reduce((s, v) => s + v, 0);
  const flourPct = rows.reduce(
    (s, r, i) => s + pct[i] * KINDS[r.kind].flour,
    0,
  );
  if (totalPercent <= 0 || flourPct <= 0) return null;
  const unit = total / totalPercent; // g por 1%
  const weights = pct.map((p) => p * unit);
  const flour = flourPct * unit;
  const water = rows.reduce(
    (s, r, i) => s + weights[i] * KINDS[r.kind].water,
    0,
  );
  return {
    flour,
    water,
    hydration: (water / flour) * 100,
    weights,
    totalPercent,
  };
}
