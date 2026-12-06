/**
 * Estimativas de descongelamento seguro (USDA FSIS, convertidas para kg):
 * geladeira a ~4 °C: cerca de 24 h para cada 2 a 2,5 kg;
 * água fria trocada a cada 30 min: cerca de 30 min para cada 0,45 a 0,5 kg.
 */

export type Method = 'geladeira' | 'agua';

export interface Food {
  id: string;
  name: string;
  /** Tempo mínimo, mesmo para pesos pequenos (h na geladeira, min na água). */
  minFridgeHours: number;
  minWaterMinutes: number;
  /** Dias que dura na geladeira depois de descongelado. */
  fridgeDaysAfter: string;
}

export const FOODS: Food[] = [
  {
    id: 'peru',
    name: 'Peru ou chester inteiro',
    minFridgeHours: 24,
    minWaterMinutes: 120,
    fridgeDaysAfter: '1 a 2 dias',
  },
  {
    id: 'frango',
    name: 'Frango inteiro ou aves',
    minFridgeHours: 12,
    minWaterMinutes: 60,
    fridgeDaysAfter: '1 a 2 dias',
  },
  {
    id: 'peca',
    name: 'Peça de carne (pernil, lombo, costela, picanha)',
    minFridgeHours: 12,
    minWaterMinutes: 60,
    fridgeDaysAfter: '3 a 5 dias',
  },
  {
    id: 'porcoes',
    name: 'Porções pequenas (bifes, carne moída, filés)',
    minFridgeHours: 8,
    minWaterMinutes: 30,
    fridgeDaysAfter: '1 a 2 dias',
  },
  {
    id: 'peixe',
    name: 'Peixes e frutos do mar',
    minFridgeHours: 8,
    minWaterMinutes: 30,
    fridgeDaysAfter: '1 a 2 dias',
  },
];

/** Horas na geladeira por kg (24 h por 2,5 kg … 24 h por 2 kg). */
export const FRIDGE_HOURS_PER_KG: [number, number] = [24 / 2.5, 24 / 2];
/** Minutos em água fria por kg (30 min por 0,5 kg … 30 min por 0,45 kg). */
export const WATER_MINUTES_PER_KG: [number, number] = [30 / 0.5, 30 / 0.45];

/** Faixa de tempo em minutos [mínimo, máximo]. */
export function thawMinutes(
  food: Food,
  method: Method,
  weightKg: number,
): [number, number] | null {
  if (!(weightKg > 0) || weightKg > 50) return null;
  if (method === 'geladeira') {
    const floor = food.minFridgeHours * 60;
    return [
      Math.max(floor, weightKg * FRIDGE_HOURS_PER_KG[0] * 60),
      Math.max(floor, weightKg * FRIDGE_HOURS_PER_KG[1] * 60),
    ];
  }
  const floor = food.minWaterMinutes;
  return [
    Math.max(floor, weightKg * WATER_MINUTES_PER_KG[0]),
    Math.max(floor, weightKg * WATER_MINUTES_PER_KG[1]),
  ];
}

/** Número de trocas de água (a cada 30 min) no tempo máximo. */
export const waterChanges = (maxMinutes: number) =>
  Math.max(0, Math.ceil(maxMinutes / 30) - 1);
