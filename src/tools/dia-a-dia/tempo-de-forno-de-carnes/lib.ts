/**
 * Tempo de forno estimado para carnes. Base: tabelas de assar do USDA FSIS e
 * receitas de referência, convertidas para kg e °C. O ajuste por temperatura
 * do forno e ponto usa um modelo simples de aquecimento (lei de Newton) a
 * partir da carne saindo da geladeira (~5 °C).
 */

export interface Doneness {
  id: string;
  label: string;
  /** Temperatura interna final, em °C. */
  internal: number;
}

export interface Meat {
  id: string;
  name: string;
  /** Forno de referência (°C) para `minPerKg`. */
  refOven: number;
  /** Minutos por kg no forno de referência e no ponto de referência. */
  minPerKg: [number, number];
  /** Tempo mínimo de forno, em minutos (peças pequenas). */
  minMinutes: number;
  doneness: Doneness[];
  /** Ponto (id) a que `minPerKg` se refere. */
  refDoneness: string;
  rest: [number, number];
  ovenRange: [number, number];
  tip: string;
}

export const START_TEMP = 5;

export const MEATS: Meat[] = [
  {
    id: 'peru',
    name: 'Peru inteiro (sem recheio)',
    refOven: 165,
    minPerKg: [30, 38],
    minMinutes: 90,
    doneness: [
      { id: 'seguro', label: 'Pronto (coxa 74 °C no mínimo)', internal: 74 },
    ],
    refDoneness: 'seguro',
    rest: [20, 30],
    ovenRange: [160, 180],
    tip: 'Meça na parte mais grossa da coxa, sem encostar no osso. Se dourar demais, cubra o peito com papel-alumínio. Recheado: some cerca de 30 min.',
  },
  {
    id: 'frango',
    name: 'Frango inteiro',
    refOven: 200,
    minPerKg: [40, 50],
    minMinutes: 45,
    doneness: [{ id: 'seguro', label: 'Pronto (74 °C)', internal: 74 }],
    refDoneness: 'seguro',
    rest: [10, 15],
    ovenRange: [180, 220],
    tip: 'Pronto quando o suco da junta da coxa sai claro e o termômetro marca 74 °C na coxa.',
  },
  {
    id: 'pernil',
    name: 'Pernil suíno (com osso)',
    refOven: 180,
    minPerKg: [50, 60],
    minMinutes: 90,
    doneness: [
      { id: 'suculento', label: 'Suculento (63 °C + descanso)', internal: 63 },
      { id: 'bem', label: 'Bem passado, desfiando (71 °C)', internal: 71 },
    ],
    refDoneness: 'bem',
    rest: [15, 20],
    ovenRange: [160, 200],
    tip: 'Asse coberto com papel-alumínio na maior parte do tempo e descubra nos últimos 30 a 40 min para dourar.',
  },
  {
    id: 'costela',
    name: 'Costela bovina (assada lenta)',
    refOven: 150,
    minPerKg: [75, 95],
    minMinutes: 180,
    doneness: [
      {
        id: 'macia',
        label: 'Macia, soltando do osso (90 a 95 °C)',
        internal: 92,
      },
    ],
    refDoneness: 'macia',
    rest: [15, 20],
    ovenRange: [130, 180],
    tip: 'Embrulhe bem em papel-alumínio (ou papel-manteiga e alumínio) e asse em forno baixo. Abra no fim, aumente o forno e doure por 20 a 30 min.',
  },
  {
    id: 'lombo',
    name: 'Lombo suíno',
    refOven: 180,
    minPerKg: [45, 55],
    minMinutes: 40,
    doneness: [
      { id: 'suculento', label: 'Suculento (63 °C + descanso)', internal: 63 },
      { id: 'bem', label: 'Bem passado (71 °C)', internal: 71 },
    ],
    refDoneness: 'bem',
    rest: [10, 15],
    ovenRange: [170, 220],
    tip: 'Lombo é magro e resseca fácil: tire do forno assim que chegar à temperatura.',
  },
  {
    id: 'picanha',
    name: 'Picanha (peça inteira)',
    refOven: 220,
    minPerKg: [28, 36],
    minMinutes: 25,
    doneness: [
      { id: 'mal', label: 'Mal passada (50 °C)', internal: 50 },
      { id: 'ao-ponto-mal', label: 'Ao ponto para mal (55 °C)', internal: 55 },
      { id: 'ao-ponto', label: 'Ao ponto (60 °C)', internal: 60 },
      { id: 'ao-ponto-bem', label: 'Ao ponto para bem (65 °C)', internal: 65 },
      { id: 'bem', label: 'Bem passada (70 °C)', internal: 70 },
    ],
    refDoneness: 'ao-ponto-mal',
    rest: [10, 10],
    ovenRange: [180, 250],
    tip: 'Asse com a gordura para cima. Tirar da geladeira 30 min antes ajuda a assar por igual.',
  },
  {
    id: 'cordeiro',
    name: 'Pernil de cordeiro',
    refOven: 180,
    minPerKg: [45, 55],
    minMinutes: 60,
    doneness: [
      { id: 'ao-ponto-mal', label: 'Rosado (57 °C)', internal: 57 },
      { id: 'ao-ponto', label: 'Ao ponto (63 °C)', internal: 63 },
      { id: 'bem', label: 'Bem passado (71 °C)', internal: 71 },
    ],
    refDoneness: 'ao-ponto',
    rest: [15, 20],
    ovenRange: [160, 220],
    tip: 'Fure e tempere de véspera. Cubra com alumínio na primeira metade do tempo.',
  },
];

const heat = (oven: number, internal: number) =>
  Math.log((oven - START_TEMP) / (oven - internal));

/** Fator de tempo relativo à referência da carne. NaN se o forno for baixo demais. */
export function timeFactor(meat: Meat, oven: number, internal: number): number {
  if (!(oven >= internal + 20)) return Number.NaN;
  const ref = meat.doneness.find((d) => d.id === meat.refDoneness);
  if (!ref) return Number.NaN;
  return heat(oven, internal) / heat(meat.refOven, ref.internal);
}

export interface RoastResult {
  /** Minutos de forno [mín, máx]. */
  cook: [number, number];
  rest: [number, number];
  factor: number;
}

export function roast(
  meat: Meat,
  weightKg: number,
  oven: number,
  donenessId: string,
): RoastResult | null {
  const done =
    meat.doneness.find((d) => d.id === donenessId) ?? meat.doneness[0];
  const factor = timeFactor(meat, oven, done.internal);
  if (!(weightKg > 0) || weightKg > 30 || !Number.isFinite(factor)) return null;
  const min = Math.max(meat.minMinutes, weightKg * meat.minPerKg[0]) * factor;
  const max = Math.max(meat.minMinutes, weightKg * meat.minPerKg[1]) * factor;
  return { cook: [Math.round(min), Math.round(max)], rest: meat.rest, factor };
}

export interface Schedule {
  preheat: Date;
  intoOven: Date;
  checkFrom: Date;
  outOfOven: Date;
  serve: Date;
}

/** Linha do tempo para servir em `serve` (pré-aquecimento de 15 min). */
export function schedule(result: RoastResult, serve: Date): Schedule {
  const at = (minutesBefore: number) =>
    new Date(serve.getTime() - minutesBefore * 60_000);
  const rest = result.rest[1];
  const [cookMin, cookMax] = result.cook;
  return {
    preheat: at(rest + cookMax + 15),
    intoOven: at(rest + cookMax),
    checkFrom: at(rest + cookMax - cookMin),
    outOfOven: at(rest),
    serve,
  };
}

/** Próxima ocorrência de um horário (minutos desde 0h) a partir de `now`. */
export function nextOccurrence(minutesOfDay: number, now: Date): Date {
  const d = new Date(now);
  d.setHours(Math.floor(minutesOfDay / 60), minutesOfDay % 60, 0, 0);
  if (d.getTime() <= now.getTime()) d.setDate(d.getDate() + 1);
  return d;
}
