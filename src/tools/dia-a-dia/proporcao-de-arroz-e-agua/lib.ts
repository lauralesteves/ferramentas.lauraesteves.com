/** Água e tempo de cozimento por tipo de arroz (panela comum, tampada). */

export const CUP_ML = 240;

export interface RiceType {
  id: string;
  name: string;
  /** Água por volume de arroz (ex.: 2 = 2 xícaras de água por 1 de arroz). */
  ratio: number;
  /** Gramas de arroz cru em 1 xícara de 240 mL (aprox.). */
  gramsPerCup: number;
  /** Minutos de cozimento depois que a água ferve (faixa). */
  cookMin: number;
  cookMax: number;
  /** Descanso tampado, fora do fogo, em minutos. */
  rest: number;
  /** Rendimento: peso cozido ÷ peso cru (aprox.). */
  yieldFactor: number;
  tip: string;
}

export const RICE_TYPES: RiceType[] = [
  {
    id: 'branco',
    name: 'Branco (agulhinha)',
    ratio: 2,
    gramsPerCup: 185,
    cookMin: 15,
    cookMax: 20,
    rest: 5,
    yieldFactor: 2.8,
    tip: 'Refogue o arroz no óleo com alho e cebola, junte a água fervente e cozinhe em fogo baixo, tampado, até secar.',
  },
  {
    id: 'parboilizado',
    name: 'Parboilizado',
    ratio: 2.5,
    gramsPerCup: 185,
    cookMin: 20,
    cookMax: 25,
    rest: 5,
    yieldFactor: 2.8,
    tip: 'Não precisa lavar. Os grãos ficam soltos mesmo com um pouco mais de água.',
  },
  {
    id: 'integral',
    name: 'Integral',
    ratio: 3,
    gramsPerCup: 190,
    cookMin: 40,
    cookMax: 45,
    rest: 10,
    yieldFactor: 2.5,
    tip: 'Deixar de molho por 30 min a 1 h reduz o tempo em uns 10 min. Se secar antes de amaciar, pingue água quente.',
  },
  {
    id: 'japones',
    name: 'Japonês (gohan)',
    ratio: 1.2,
    gramsPerCup: 200,
    cookMin: 12,
    cookMax: 15,
    rest: 10,
    yieldFactor: 2.2,
    tip: 'Lave até a água sair quase limpa e deixe de molho 30 min. Não abra a tampa durante o cozimento.',
  },
  {
    id: 'basmati',
    name: 'Basmati / jasmim',
    ratio: 1.5,
    gramsPerCup: 180,
    cookMin: 12,
    cookMax: 15,
    rest: 10,
    yieldFactor: 2.6,
    tip: 'Lave bem e deixe de molho 20 a 30 min para grãos longos e soltos.',
  },
  {
    id: 'arboreo',
    name: 'Arbóreo (risoto)',
    ratio: 3.5,
    gramsPerCup: 200,
    cookMin: 18,
    cookMax: 20,
    rest: 2,
    yieldFactor: 2.6,
    tip: 'Não lave. Use caldo quente e adicione uma concha por vez, mexendo, até ficar al dente e cremoso. A quantidade de caldo é aproximada.',
  },
];

export type Unit = 'g' | 'xicaras';

export interface RiceResult {
  grams: number;
  cups: number;
  waterMl: number;
  cookedG: number;
  /** Porções de acompanhamento (~60 g cru por pessoa). */
  servings: number;
  totalMinMax: [number, number];
}

export const GRAMS_PER_SERVING = 60;

export function computeRice(
  type: RiceType,
  amount: number,
  unit: Unit,
): RiceResult | null {
  if (!(amount > 0)) return null;
  const cups = unit === 'xicaras' ? amount : amount / type.gramsPerCup;
  const grams = unit === 'g' ? amount : amount * type.gramsPerCup;
  return {
    grams,
    cups,
    waterMl: cups * CUP_ML * type.ratio,
    cookedG: grams * type.yieldFactor,
    servings: grams / GRAMS_PER_SERVING,
    totalMinMax: [type.cookMin + type.rest, type.cookMax + type.rest],
  };
}
