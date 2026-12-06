/** Conversão entre algarismos arábicos e romanos. */

const TABLE: [string, number][] = [
  ['M', 1000],
  ['CM', 900],
  ['D', 500],
  ['CD', 400],
  ['C', 100],
  ['XC', 90],
  ['L', 50],
  ['XL', 40],
  ['X', 10],
  ['IX', 9],
  ['V', 5],
  ['IV', 4],
  ['I', 1],
];

const VALUES: Record<string, number> = {
  I: 1,
  V: 5,
  X: 10,
  L: 50,
  C: 100,
  D: 500,
  M: 1000,
};

export const MAX_STANDARD = 3999;
/** Com vínculo (barra em cima = ×1000). */
export const MAX_VINCULUM = 3_999_999;

const OVERLINE = '̅';

export interface Part {
  symbol: string;
  value: number;
}

/** Peças que formam o número (ex.: 1994 → M, CM, XC, IV). */
export function romanParts(n: number): Part[] {
  const parts: Part[] = [];
  let rest = n;
  for (const [symbol, value] of TABLE) {
    while (rest >= value) {
      parts.push({ symbol, value });
      rest -= value;
    }
  }
  return parts;
}

const overline = (roman: string) =>
  [...roman].map((c) => c + OVERLINE).join('');

/**
 * Arábico → romano. De 1 a 3.999 na forma clássica; de 4.000 a 3.999.999 usa
 * vínculo (barra sobre as letras multiplica por mil).
 */
export function toRoman(n: number): string {
  if (!Number.isInteger(n) || n < 1 || n > MAX_VINCULUM)
    throw new RangeError(`Use um inteiro de 1 a ${MAX_VINCULUM}`);
  const plain = (x: number) =>
    romanParts(x)
      .map((p) => p.symbol)
      .join('');
  if (n <= MAX_STANDARD) return plain(n);
  const thousands = Math.floor(n / 1000);
  return overline(plain(thousands)) + plain(n % 1000);
}

const CANONICAL = /^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/;

export type FromRoman =
  | { ok: true; value: number }
  | { ok: false; error: string; suggestion?: { value: number; roman: string } };

/** Romano → arábico, validando a forma clássica (1 a 3.999). */
export function fromRoman(input: string): FromRoman {
  const s = input.trim().toUpperCase();
  if (s === '') return { ok: false, error: 'Digite um número romano.' };
  if (s.includes(OVERLINE))
    return {
      ok: false,
      error: 'Números com barra (vínculo) só na direção arábico → romano.',
    };
  if (!/^[IVXLCDM]+$/.test(s))
    return { ok: false, error: 'Use só as letras I, V, X, L, C, D e M.' };
  if (CANONICAL.test(s)) {
    let total = 0;
    for (let i = 0; i < s.length; i += 1) {
      const v = VALUES[s[i]];
      const next = VALUES[s[i + 1]] ?? 0;
      total += v < next ? -v : v;
    }
    return { ok: true, value: total };
  }
  // Leitura tolerante para sugerir a forma correta (IIII → IV).
  let total = 0;
  for (let i = 0; i < s.length; i += 1) {
    const v = VALUES[s[i]];
    const next = VALUES[s[i + 1]] ?? 0;
    total += v < next ? -v : v;
  }
  const suggestion =
    total >= 1 && total <= MAX_STANDARD
      ? { value: total, roman: toRoman(total) }
      : undefined;
  return {
    ok: false,
    error: 'Esse não é um número romano bem formado.',
    suggestion,
  };
}

export type Detected =
  | { direction: 'toRoman'; value: number; roman: string; parts: Part[] }
  | { direction: 'fromRoman'; value: number; roman: string; parts: Part[] }
  | {
      direction: 'error';
      error: string;
      suggestion?: { value: number; roman: string };
    }
  | { direction: 'empty' };

/** Descobre a direção pela entrada: dígitos → romano; letras → arábico. */
export function convert(input: string): Detected {
  const s = input.trim().replace(/[.\s]/g, '');
  if (s === '') return { direction: 'empty' };
  if (/^\d+$/.test(s)) {
    const n = Number(s);
    if (n < 1 || n > MAX_VINCULUM)
      return {
        direction: 'error',
        error:
          n === 0
            ? 'Os romanos não tinham zero.'
            : 'Use um número de 1 a 3.999.999.',
      };
    const parts =
      n <= MAX_STANDARD
        ? romanParts(n)
        : [
            ...romanParts(Math.floor(n / 1000)).map((p) => ({
              symbol: overline(p.symbol),
              value: p.value * 1000,
            })),
            ...romanParts(n % 1000),
          ];
    return { direction: 'toRoman', value: n, roman: toRoman(n), parts };
  }
  const r = fromRoman(s);
  if (!r.ok)
    return { direction: 'error', error: r.error, suggestion: r.suggestion };
  return {
    direction: 'fromRoman',
    value: r.value,
    roman: s.toUpperCase(),
    parts: romanParts(r.value),
  };
}
