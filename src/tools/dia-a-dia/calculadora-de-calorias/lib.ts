/** Gasto energético pela equação de Mifflin-St Jeor (1990). */

export type Sex = 'feminino' | 'masculino';

export interface ActivityLevel {
  id: string;
  label: string;
  description: string;
  factor: number;
}

export const ACTIVITY_LEVELS: ActivityLevel[] = [
  {
    id: 'sedentario',
    label: 'Sedentário',
    description: 'Pouco ou nenhum exercício, trabalho sentado.',
    factor: 1.2,
  },
  {
    id: 'leve',
    label: 'Levemente ativo',
    description: 'Exercício leve 1 a 3 dias por semana.',
    factor: 1.375,
  },
  {
    id: 'moderado',
    label: 'Moderadamente ativo',
    description: 'Exercício moderado 3 a 5 dias por semana.',
    factor: 1.55,
  },
  {
    id: 'intenso',
    label: 'Muito ativo',
    description: 'Exercício intenso 6 a 7 dias por semana.',
    factor: 1.725,
  },
  {
    id: 'extremo',
    label: 'Extremamente ativo',
    description: 'Treino pesado diário ou trabalho físico intenso.',
    factor: 1.9,
  },
];

export interface Goal {
  id: string;
  label: string;
  /** Ajuste diário em kcal sobre o GET. */
  delta: number;
  hint: string;
}

export const GOALS: Goal[] = [
  {
    id: 'perder',
    label: 'Perder peso',
    delta: -500,
    hint: 'cerca de 0,5 kg por semana',
  },
  {
    id: 'perder-leve',
    label: 'Perder peso devagar',
    delta: -250,
    hint: 'cerca de 0,25 kg por semana',
  },
  { id: 'manter', label: 'Manter o peso', delta: 0, hint: 'equilíbrio' },
  {
    id: 'ganhar-leve',
    label: 'Ganhar peso devagar',
    delta: 250,
    hint: 'cerca de 0,25 kg por semana',
  },
  {
    id: 'ganhar',
    label: 'Ganhar peso',
    delta: 500,
    hint: 'cerca de 0,5 kg por semana',
  },
];

/** Mínimos usuais de referência abaixo dos quais se recomenda acompanhamento. */
export const MIN_KCAL: Record<Sex, number> = {
  feminino: 1200,
  masculino: 1500,
};

export interface Inputs {
  sex: Sex;
  age: number;
  weightKg: number;
  heightCm: number;
  activityFactor: number;
}

export function validate(input: Inputs): string | null {
  const { age, weightKg, heightCm } = input;
  if (![age, weightKg, heightCm].every(Number.isFinite)) return 'incompleto';
  if (age < 15 || age > 100)
    return 'A equação vale para idades de 15 a 100 anos.';
  if (weightKg < 30 || weightKg > 300)
    return 'Informe um peso entre 30 e 300 kg.';
  if (heightCm < 120 || heightCm > 250)
    return 'Informe uma altura entre 120 e 250 cm.';
  return null;
}

/** Taxa metabólica basal (kcal/dia). */
export function bmr({ sex, age, weightKg, heightCm }: Inputs): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return sex === 'masculino' ? base + 5 : base - 161;
}

/** Gasto energético total (kcal/dia). */
export const tdee = (input: Inputs) => bmr(input) * input.activityFactor;

/** IMC (kg/m²). */
export const bmi = (weightKg: number, heightCm: number) =>
  weightKg / (heightCm / 100) ** 2;

export function bmiLabel(value: number): string {
  if (!Number.isFinite(value)) return '';
  if (value < 18.5) return 'abaixo do peso';
  if (value < 25) return 'peso adequado';
  if (value < 30) return 'sobrepeso';
  return 'obesidade';
}

export interface GoalResult extends Goal {
  kcal: number;
  belowMinimum: boolean;
}

export function goals(input: Inputs): GoalResult[] {
  const total = tdee(input);
  return GOALS.map((goal) => {
    const kcal = Math.round(total + goal.delta);
    return { ...goal, kcal, belowMinimum: kcal < MIN_KCAL[input.sex] };
  });
}
