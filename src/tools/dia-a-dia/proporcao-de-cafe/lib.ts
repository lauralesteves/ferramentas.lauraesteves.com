/** Proporções de café por método (gramas de café : mL de água). */

export interface Method {
  id: string;
  name: string;
  /** Faixa recomendada de água por grama de café. */
  min: number;
  max: number;
  default: number;
  /** Água retida no pó (mL por g de café) para estimar a bebida. */
  absorption: number;
  /** Se true, a proporção é café : bebida (espresso), não café : água. */
  yieldRatio?: boolean;
  grind: string;
  temperature: string;
  time: string;
  /** Dose típica de café (g) para preencher o campo. */
  typicalDose: number;
}

export const METHODS: Method[] = [
  {
    id: 'coado',
    name: 'Coado / V60',
    min: 15,
    max: 17,
    default: 16,
    absorption: 2,
    grind: 'média-fina (açúcar refinado)',
    temperature: '90 a 96 °C (água logo antes de ferver)',
    time: '2 min 30 s a 3 min 30 s',
    typicalDose: 20,
  },
  {
    id: 'prensa',
    name: 'Prensa francesa',
    min: 12,
    max: 15,
    default: 14,
    absorption: 2,
    grind: 'grossa (sal grosso)',
    temperature: '92 a 96 °C',
    time: '4 min de infusão',
    typicalDose: 30,
  },
  {
    id: 'aeropress',
    name: 'AeroPress',
    min: 12,
    max: 16,
    default: 14,
    absorption: 2,
    grind: 'média-fina',
    temperature: '80 a 92 °C',
    time: '1 a 2 min',
    typicalDose: 15,
  },
  {
    id: 'moka',
    name: 'Moka (cafeteira italiana)',
    min: 7,
    max: 10,
    default: 9,
    absorption: 1.5,
    grind: 'fina, mas mais grossa que a do espresso',
    temperature: 'água já quente na base, fogo baixo',
    time: 'até começar a borbulhar (3 a 5 min)',
    typicalDose: 15,
  },
  {
    id: 'espresso',
    name: 'Espresso',
    min: 1.5,
    max: 2.5,
    default: 2,
    absorption: 0,
    yieldRatio: true,
    grind: 'muito fina',
    temperature: '90 a 94 °C (na máquina)',
    time: '25 a 30 s de extração',
    typicalDose: 18,
  },
  {
    id: 'cold-brew',
    name: 'Cold brew',
    min: 5,
    max: 10,
    default: 8,
    absorption: 2.5,
    grind: 'grossa',
    temperature: 'água fria ou ambiente, depois geladeira',
    time: '12 a 24 h na geladeira',
    typicalDose: 100,
  },
];

export type Basis = 'cafe' | 'agua';

export interface Recipe {
  coffeeG: number;
  /** Água (ou bebida, no espresso) em mL. */
  waterMl: number;
  /** Bebida estimada na xícara, em mL. */
  beverageMl: number;
}

/**
 * Calcula a receita a partir do café (g) ou da água/bebida (mL).
 * 1 mL de água ≈ 1 g.
 */
export function recipe(
  method: Method,
  ratio: number,
  basis: Basis,
  amount: number,
): Recipe | null {
  if (!(ratio > 0) || !(amount > 0)) return null;
  const coffeeG = basis === 'cafe' ? amount : amount / ratio;
  const waterMl = basis === 'cafe' ? amount * ratio : amount;
  const beverageMl = method.yieldRatio
    ? waterMl
    : Math.max(0, waterMl - coffeeG * method.absorption);
  return { coffeeG, waterMl, beverageMl };
}

/** Colheres de sopa rasas de pó (≈ 6 g cada; varia com a moagem). */
export const tablespoons = (coffeeG: number) => coffeeG / 6;
