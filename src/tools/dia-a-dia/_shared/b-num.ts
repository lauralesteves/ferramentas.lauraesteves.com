import { parseNumber } from '../../../lib/format';

/** Converte texto em número; devolve `fallback` se vazio ou inválido. */
export const num = (input: string, fallback = 0): number => {
  const value = parseNumber(input);
  return Number.isFinite(value) ? value : fallback;
};

/** Arredonda para cima em múltiplos de `step` (ex.: 0,1 m). */
export const ceilTo = (value: number, step: number): number => {
  if (!Number.isFinite(value)) return value;
  // tolera erros de ponto flutuante (0.30000000000000004 → 0,3)
  return Math.ceil(value / step - 1e-9) * step;
};

/** Arredonda para `decimals` casas. */
export const round = (value: number, decimals = 0): number => {
  const f = 10 ** decimals;
  return Math.round(value * f) / f;
};

/** Gera um id curto local (não criptográfico). */
let counter = 0;
export const localId = (prefix = 'i'): string => {
  counter += 1;
  return `${prefix}${Date.now().toString(36)}${counter.toString(36)}`;
};
