/** Volume e peso aproximado de aquários retangulares (medidas em cm). */

export const GLASS_DENSITY = 2.5; // g/cm³ (vidro comum)
export const SUBSTRATE_DENSITY = 1.6; // kg/L (areia ou cascalho seco, aprox.)
export const WATER_DENSITY = { doce: 1.0, salgada: 1.025 } as const;

export type WaterType = keyof typeof WATER_DENSITY;

export interface TankInput {
  /** Medidas externas em cm. */
  length: number;
  width: number;
  height: number;
  /** Espessura do vidro em mm (0 = ignorar). */
  glassMm: number;
  /** Distância da água até a borda, em cm. */
  gapCm: number;
  /** Altura da camada de substrato, em cm. */
  substrateCm: number;
  water: WaterType;
}

export interface TankResult {
  /** Volume bruto pelas medidas externas, em L. */
  grossLiters: number;
  /** Volume interno total (descontando o vidro), em L. */
  innerLiters: number;
  /** Água de fato (descontando vidro, folga e substrato), em L. */
  waterLiters: number;
  substrateLiters: number;
  waterKg: number;
  substrateKg: number;
  glassKg: number;
  totalKg: number;
}

export function validate(i: TankInput): string | null {
  const dims = [i.length, i.width, i.height];
  if (!dims.every((n) => Number.isFinite(n) && n > 0))
    return 'Informe comprimento, largura e altura.';
  const extras = [i.glassMm, i.gapCm, i.substrateCm];
  if (!extras.every((n) => Number.isFinite(n) && n >= 0))
    return 'Vidro, folga e substrato não podem ser negativos.';
  const t = i.glassMm / 10;
  if (i.length - 2 * t <= 0 || i.width - 2 * t <= 0)
    return 'O vidro está mais grosso que o aquário.';
  if (i.height - t - i.gapCm - i.substrateCm <= 0)
    return 'Folga e substrato ocupam toda a altura.';
  return null;
}

export function compute(i: TankInput): TankResult {
  const t = i.glassMm / 10;
  const innerL = i.length - 2 * t;
  const innerW = i.width - 2 * t;
  const innerH = i.height - t;
  const base = innerL * innerW;
  const grossLiters = (i.length * i.width * i.height) / 1000;
  const innerLiters = (base * innerH) / 1000;
  const waterLiters =
    (base * Math.max(0, innerH - i.gapCm - i.substrateCm)) / 1000;
  const substrateLiters = (base * i.substrateCm) / 1000;
  const waterKg = waterLiters * WATER_DENSITY[i.water];
  const substrateKg = substrateLiters * SUBSTRATE_DENSITY;
  // Fundo + 2 frentes + 2 laterais (aquário sem tampa de vidro).
  const glassArea =
    i.length * i.width + 2 * i.length * i.height + 2 * i.width * i.height;
  const glassKg = (glassArea * t * GLASS_DENSITY) / 1000;
  return {
    grossLiters,
    innerLiters,
    waterLiters,
    substrateLiters,
    waterKg,
    substrateKg,
    glassKg,
    totalKg: waterKg + substrateKg + glassKg,
  };
}
