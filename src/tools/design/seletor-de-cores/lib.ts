import { type Hsl, hslToRgb, rgbToHex } from '../_shared/color';

export const SCALE_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];

/** Luminosidade (HSL) de cada degrau da escala, do mais claro ao mais escuro. */
const LIGHTNESS = [96, 90, 80, 70, 60, 50, 40, 30, 20, 12];

/**
 * Escala de tons no estilo 50–900, mantendo matiz e saturação da cor.
 * Útil para montar variáveis de tema.
 */
export function colorScale(hsl: Hsl): { step: number; hex: string }[] {
  return SCALE_STEPS.map((step, i) => ({
    step,
    hex: rgbToHex(hslToRgb({ h: hsl.h, s: hsl.s, l: LIGHTNESS[i] })),
  }));
}

/** Adiciona a cor no topo do histórico, sem repetir, com limite de itens. */
export function pushRecent(list: string[], hex: string, max = 12): string[] {
  return [hex, ...list.filter((c) => c !== hex)].slice(0, max);
}

export function scaleToCss(
  name: string,
  scale: { step: number; hex: string }[],
) {
  const safe =
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-') || 'cor';
  return `:root {\n${scale.map((s) => `  --${safe}-${s.step}: ${s.hex};`).join('\n')}\n}`;
}
