export type PizzaStyle = 'napolitana' | 'nova-iorquina' | 'pan' | 'romana';
export type YeastType = 'seco' | 'fresco';

export interface PizzaParams {
  pizzas: number;
  ballWeight: number; // g por bolinha
  hydration: number; // % sobre a farinha
  salt: number; // %
  yeast: number; // %
  yeastType: YeastType;
  oil: number; // %
  sugar: number; // %
  waste: number; // % de sobra para perdas na bancada
}

export interface PizzaPreset extends Omit<PizzaParams, 'pizzas' | 'waste'> {
  label: string;
  description: string;
}

export const PRESETS: Record<PizzaStyle, PizzaPreset> = {
  napolitana: {
    label: 'Napolitana',
    description:
      'Borda alta e aerada, forno muito quente (acima de 400 °C). Só farinha, água, sal e fermento.',
    ballWeight: 260,
    hydration: 63,
    salt: 2.8,
    yeast: 0.2,
    yeastType: 'fresco',
    oil: 0,
    sugar: 0,
  },
  'nova-iorquina': {
    label: 'Nova-iorquina',
    description:
      'Grande e fina, dobrável. Leva um pouco de azeite e açúcar para dourar em forno doméstico.',
    ballWeight: 300,
    hydration: 63,
    salt: 2.5,
    yeast: 0.4,
    yeastType: 'seco',
    oil: 3,
    sugar: 2,
  },
  pan: {
    label: 'Pan (de forma)',
    description:
      'Massa alta assada na forma untada, fofa por dentro e crocante no fundo.',
    ballWeight: 450,
    hydration: 70,
    salt: 2.2,
    yeast: 0.6,
    yeastType: 'seco',
    oil: 4,
    sugar: 1,
  },
  romana: {
    label: 'Romana (tonda)',
    description:
      'Fina e crocante, aberta com rolo. Pouca hidratação e um fio de azeite.',
    ballWeight: 180,
    hydration: 58,
    salt: 2.5,
    yeast: 0.4,
    yeastType: 'seco',
    oil: 4,
    sugar: 0,
  },
};

/** Fresco ≈ 3 × seco instantâneo (aproximação usual). */
export const FRESH_PER_DRY = 3;

export interface PizzaResult {
  total: number;
  flour: number;
  water: number;
  salt: number;
  yeast: number;
  yeastOther: number;
  oil: number;
  sugar: number;
  /** Soma das porcentagens (100 = só farinha). */
  totalPercent: number;
}

export function calcPizza(p: PizzaParams): PizzaResult | null {
  const values = [
    p.pizzas,
    p.ballWeight,
    p.hydration,
    p.salt,
    p.yeast,
    p.oil,
    p.sugar,
    p.waste,
  ];
  if (values.some((v) => !Number.isFinite(v) || v < 0)) return null;
  if (p.pizzas <= 0 || p.ballWeight <= 0) return null;
  const totalPercent = 100 + p.hydration + p.salt + p.yeast + p.oil + p.sugar;
  const total = p.pizzas * p.ballWeight * (1 + p.waste / 100);
  const flour = (total * 100) / totalPercent;
  const part = (pct: number) => (flour * pct) / 100;
  const yeast = part(p.yeast);
  return {
    total,
    flour,
    water: part(p.hydration),
    salt: part(p.salt),
    yeast,
    yeastOther:
      p.yeastType === 'seco' ? yeast * FRESH_PER_DRY : yeast / FRESH_PER_DRY,
    oil: part(p.oil),
    sugar: part(p.sugar),
    totalPercent,
  };
}
