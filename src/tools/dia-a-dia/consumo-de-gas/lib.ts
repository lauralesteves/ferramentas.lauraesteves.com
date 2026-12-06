export interface Burner {
  name: string;
  /** Consumo em kg/h. */
  rate: number;
  /** Horas de uso por dia. */
  hours: number;
}

export const CYLINDERS = {
  P13: { label: 'P13 (13 kg)', kg: 13 },
  P20: { label: 'P20 (20 kg, empilhadeira)', kg: 20 },
  P45: { label: 'P45 (45 kg)', kg: 45 },
} as const;

export const TYPICAL_RATES = [
  { name: 'Boca normal', rate: 0.2 },
  { name: 'Boca grande (tripla chama)', rate: 0.3 },
  { name: 'Forno', rate: 0.3 },
] as const;

export interface GasResult {
  /** kg por dia. */
  daily: number;
  /** Duração do botijão em dias. */
  days: number;
  /** kg por mês (30 dias). */
  monthly: number;
  cylindersPerMonth: number;
  costPerKg: number;
  costPerMonth: number;
  costPerDay: number;
}

export function gasUsage(
  burners: Burner[],
  cylinderKg: number,
  price: number,
): GasResult | null {
  if (!(cylinderKg > 0)) return null;
  const daily = burners.reduce(
    (s, b) =>
      s +
      (Number.isFinite(b.rate) &&
      b.rate > 0 &&
      Number.isFinite(b.hours) &&
      b.hours > 0
        ? b.rate * b.hours
        : 0),
    0,
  );
  if (daily <= 0) return null;
  const monthly = daily * 30;
  const costPerKg =
    Number.isFinite(price) && price > 0 ? price / cylinderKg : Number.NaN;
  return {
    daily,
    days: cylinderKg / daily,
    monthly,
    cylindersPerMonth: monthly / cylinderKg,
    costPerKg,
    costPerMonth: monthly * costPerKg,
    costPerDay: daily * costPerKg,
  };
}
