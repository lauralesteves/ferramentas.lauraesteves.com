/** Conversões entre bases numéricas (com BigInt) e entre texto e bytes. */

export type Base = 2 | 8 | 10 | 16;

const DIGITS: Record<Base, RegExp> = {
  2: /^[01]+$/,
  8: /^[0-7]+$/,
  10: /^\d+$/,
  16: /^[0-9a-f]+$/i,
};

const PREFIX: Record<Base, RegExp> = {
  2: /^0b/i,
  8: /^0o/i,
  10: /^$/,
  16: /^0x/i,
};

export const BASE_NAMES: Record<Base, string> = {
  2: 'binário',
  8: 'octal',
  10: 'decimal',
  16: 'hexadecimal',
};

/**
 * Lê um inteiro de qualquer tamanho. Aceita sinal, prefixo (0b, 0o, 0x),
 * espaços e _ como separadores. Retorna null se for inválido.
 */
export function parseInteger(input: string, base: Base): bigint | null {
  let s = input.trim().replace(/[\s_]/g, '');
  if (!s) return null;
  let negative = false;
  if (s[0] === '-' || s[0] === '+') {
    negative = s[0] === '-';
    s = s.slice(1);
  }
  if (base !== 10) s = s.replace(PREFIX[base], '');
  if (!DIGITS[base].test(s)) return null;
  const prefix =
    base === 2 ? '0b' : base === 8 ? '0o' : base === 16 ? '0x' : '';
  const value = BigInt(prefix + s);
  return negative ? -value : value;
}

/** Escreve em grupos (4 para binário/hex, 3 para decimal/octal). */
export function formatInteger(
  value: bigint,
  base: Base,
  options: { group?: boolean; upper?: boolean } = {},
): string {
  const negative = value < 0n;
  let s = (negative ? -value : value).toString(base);
  if (options.upper) s = s.toUpperCase();
  if (options.group) {
    const size = base === 2 || base === 16 ? 4 : 3;
    const sep = base === 10 ? '.' : ' ';
    if (base === 2 && s.length % 4)
      s = s.padStart(s.length + 4 - (s.length % 4), '0');
    const parts: string[] = [];
    for (let end = s.length; end > 0; end -= size)
      parts.unshift(s.slice(Math.max(0, end - size), end));
    s = parts.join(sep);
  }
  return (negative ? '-' : '') + s;
}

export const bitLength = (value: bigint): number =>
  value === 0n ? 1 : (value < 0n ? -value : value).toString(2).length;

/** Bytes UTF-8 do texto, cada um escrito na base escolhida. */
export function textToCodes(text: string, base: Base, upper = false): string {
  const width = base === 2 ? 8 : base === 8 ? 3 : base === 16 ? 2 : 0;
  return Array.from(new TextEncoder().encode(text), (b) => {
    const s = b.toString(base).padStart(width, '0');
    return upper ? s.toUpperCase() : s;
  }).join(' ');
}

export class CodesError extends Error {}

/**
 * Converte de volta uma sequência de bytes para texto UTF-8. Bytes separados
 * por espaço, vírgula ou quebra de linha; binário e hex também podem vir colados.
 */
export function codesToText(input: string, base: Base): string {
  const clean = input.trim();
  if (!clean) return '';
  let tokens = clean.split(/[\s,;]+/).filter(Boolean);
  const width = base === 2 ? 8 : base === 16 ? 2 : 0;
  if (width && tokens.length === 1 && tokens[0].length > width) {
    const t = tokens[0].replace(base === 16 ? /^0x/i : /^0b/i, '');
    if (t.length % width)
      throw new CodesError(
        `A sequência colada precisa ter múltiplos de ${width} dígitos.`,
      );
    tokens = t.match(new RegExp(`.{${width}}`, 'g')) ?? [];
  }
  const bytes = tokens.map((t, i) => {
    const v = parseInteger(t, base);
    if (v === null || v < 0n || v > 255n)
      throw new CodesError(
        `"${t}" (item ${i + 1}) não é um byte ${BASE_NAMES[base]} válido (0 a 255).`,
      );
    return Number(v);
  });
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(
      new Uint8Array(bytes),
    );
  } catch {
    throw new CodesError('Os bytes não formam um texto UTF-8 válido.');
  }
}
