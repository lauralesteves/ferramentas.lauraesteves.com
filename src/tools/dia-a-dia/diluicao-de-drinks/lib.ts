export type Method = 'mexido' | 'batido' | 'montado' | 'personalizado';

export const METHODS: Record<
  Exclude<Method, 'personalizado'>,
  { label: string; range: string; default: number }
> = {
  mexido: { label: 'Mexido', range: '20–25%', default: 22 },
  batido: { label: 'Batido', range: '25–30%', default: 28 },
  montado: { label: 'Montado no gelo', range: '10–15%', default: 12 },
};

export interface Ingredient {
  name: string;
  /** Volume em mL. */
  ml: number;
  /** Teor alcoólico em % (ABV). */
  abv: number;
}

/** Densidade do etanol, g/mL. */
export const ETHANOL_DENSITY = 0.789;

export interface DrinkResult {
  /** Volume antes da diluição. */
  volume: number;
  /** mL de álcool puro. */
  alcohol: number;
  /** g de álcool puro. */
  alcoholGrams: number;
  abvBefore: number;
  water: number;
  finalVolume: number;
  abvFinal: number;
}

export function dilute(
  ingredients: Ingredient[],
  dilutionPct: number,
): DrinkResult | null {
  const valid = ingredients.filter((i) => Number.isFinite(i.ml) && i.ml > 0);
  const volume = valid.reduce((s, i) => s + i.ml, 0);
  if (volume <= 0 || !Number.isFinite(dilutionPct) || dilutionPct < 0)
    return null;
  const alcohol = valid.reduce(
    (s, i) =>
      s +
      (i.ml *
        (Number.isFinite(i.abv) ? Math.min(Math.max(i.abv, 0), 100) : 0)) /
        100,
    0,
  );
  const water = (volume * dilutionPct) / 100;
  const finalVolume = volume + water;
  return {
    volume,
    alcohol,
    alcoholGrams: alcohol * ETHANOL_DENSITY,
    abvBefore: (alcohol / volume) * 100,
    water,
    finalVolume,
    abvFinal: (alcohol / finalVolume) * 100,
  };
}
