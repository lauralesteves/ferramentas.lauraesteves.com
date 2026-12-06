export type Modal = 'expresso' | 'aereo' | 'rodoviario' | 'personalizado';

export interface Factor {
  /** "divisor": cm³ por kg; "densidade": kg por m³. */
  kind: 'divisor' | 'densidade';
  value: number;
}

export const MODALS: Record<
  Exclude<Modal, 'personalizado'>,
  { label: string; factor: Factor; note: string }
> = {
  expresso: {
    label: 'Correios / expressas',
    factor: { kind: 'divisor', value: 6000 },
    note: 'Correios e transportadoras expressas costumam usar 6.000 cm³/kg.',
  },
  aereo: {
    label: 'Aéreo (IATA)',
    factor: { kind: 'divisor', value: 6000 },
    note: 'Padrão IATA: 6.000 cm³/kg, o mesmo que 166,7 kg/m³.',
  },
  rodoviario: {
    label: 'Rodoviário',
    factor: { kind: 'densidade', value: 300 },
    note: 'Fracionado rodoviário costuma usar 300 kg/m³; varia por transportadora.',
  },
};

export interface CubedInput {
  length: number;
  width: number;
  height: number;
  realWeight: number;
  qty: number;
  factor: Factor;
}

export interface CubedResult {
  /** Volume total em m³. */
  volume: number;
  cubed: number;
  real: number;
  charged: number;
  basis: 'real' | 'cubado';
}

export function cubedWeight(i: CubedInput): CubedResult | null {
  const dims = [i.length, i.width, i.height, i.qty, i.factor.value];
  if (dims.some((v) => !Number.isFinite(v) || v <= 0)) return null;
  const qty = Math.floor(i.qty);
  if (qty < 1) return null;
  const cm3 = i.length * i.width * i.height * qty;
  const volume = cm3 / 1_000_000;
  const cubed =
    i.factor.kind === 'divisor'
      ? cm3 / i.factor.value
      : volume * i.factor.value;
  const real =
    Number.isFinite(i.realWeight) && i.realWeight > 0 ? i.realWeight * qty : 0;
  return {
    volume,
    cubed,
    real,
    charged: Math.max(cubed, real),
    basis: cubed > real ? 'cubado' : 'real',
  };
}
