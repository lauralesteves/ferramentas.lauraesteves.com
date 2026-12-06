export const pxToRem = (px: number, base: number) => px / base;
export const remToPx = (rem: number, base: number) => rem * base;

/** Número enxuto para CSS: até 4 casas, sem zeros sobrando, com ponto. */
export function cssNumber(n: number): string {
  if (!Number.isFinite(n)) return '';
  const fixed = Math.round(n * 10000) / 10000;
  return String(Object.is(fixed, -0) ? 0 : fixed);
}

export const REFERENCE_PX = [
  1, 2, 4, 6, 8, 10, 12, 13, 14, 15, 16, 18, 20, 22, 24, 28, 32, 36, 40, 44, 48,
  56, 64, 72, 80, 96, 128,
];

export interface ConvertOptions {
  base: number;
  /** Mantém em px valores com módulo até este número (ex.: bordas de 1px). */
  keepUpTo: number;
}

/** Troca todos os valores em px de um trecho de CSS por rem. */
export function convertCss(
  css: string,
  { base, keepUpTo }: ConvertOptions,
): {
  output: string;
  count: number;
} {
  let count = 0;
  const output = css.replace(
    /(^|[^\w.-])(-?\d*\.?\d+)px\b/g,
    (match, before: string, value: string) => {
      const n = Number(value);
      if (!Number.isFinite(n) || Math.abs(n) <= keepUpTo) return match;
      count += 1;
      return n === 0 ? `${before}0` : `${before}${cssNumber(n / base)}rem`;
    },
  );
  return { output, count };
}
