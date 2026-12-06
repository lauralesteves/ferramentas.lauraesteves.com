/** Volume de piscinas (medidas em metros). */

export type Shape = 'retangular' | 'redonda' | 'oval';

export interface PoolInput {
  shape: Shape;
  /** Comprimento (retangular/oval) ou diâmetro (redonda), em m. */
  length: number;
  /** Largura (retangular/oval), em m. Ignorada na redonda. */
  width: number;
  /** Profundidade da água no lado raso, em m. */
  shallow: number;
  /** Profundidade da água no lado fundo, em m (igual ao raso se constante). */
  deep: number;
}

/** Área da superfície da água em m². */
export function surfaceArea({ shape, length, width }: PoolInput): number {
  if (shape === 'redonda') return Math.PI * (length / 2) ** 2;
  if (shape === 'oval') return (Math.PI / 4) * length * width;
  return length * width;
}

export const averageDepth = ({ shallow, deep }: PoolInput) =>
  (shallow + deep) / 2;

export function isValid(input: PoolInput): boolean {
  const dims =
    input.shape === 'redonda'
      ? [input.length, input.shallow, input.deep]
      : [input.length, input.width, input.shallow, input.deep];
  return dims.every((n) => Number.isFinite(n) && n > 0);
}

/** Volume em m³ (fundo em rampa linear: profundidade média). */
export const volumeM3 = (input: PoolInput) =>
  isValid(input) ? surfaceArea(input) * averageDepth(input) : Number.NaN;

/** Minutos para encher `liters` com vazão em L/min. */
export const fillMinutes = (liters: number, flowLpm: number) =>
  flowLpm > 0 ? liters / flowLpm : Number.NaN;

/**
 * Gramas de produto para elevar o cloro livre em `ppm` (mg/L).
 * `activePct`: teor de cloro ativo do produto (ex.: 65 no hipoclorito de cálcio).
 */
export const chlorineGrams = (
  liters: number,
  ppm: number,
  activePct: number,
) => (activePct > 0 ? (liters * ppm) / 1000 / (activePct / 100) : Number.NaN);
