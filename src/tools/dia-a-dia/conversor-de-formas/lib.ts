export type Shape = 'redonda' | 'quadrada' | 'retangular';

export interface Pan {
  shape: Shape;
  /** Diâmetro (redonda), lado (quadrada) ou largura (retangular), em cm. */
  a: number;
  /** Comprimento da retangular, em cm. */
  b: number;
  /** Furo central (forma de pudim/anel), diâmetro em cm. 0 = sem furo. */
  hole: number;
}

export function panArea(p: Pan): number {
  if (!(p.a > 0)) return Number.NaN;
  let area: number;
  if (p.shape === 'redonda') area = Math.PI * (p.a / 2) ** 2;
  else if (p.shape === 'quadrada') area = p.a * p.a;
  else {
    if (!(p.b > 0)) return Number.NaN;
    area = p.a * p.b;
  }
  const hole = p.hole > 0 ? Math.PI * (p.hole / 2) ** 2 : 0;
  return hole < area ? area - hole : Number.NaN;
}

/** Lê um número no início da linha: "200", "1,5", "1/2", "1 1/2", "½". */
const UNICODE_FRACTIONS: Record<string, number> = {
  '½': 0.5,
  '⅓': 1 / 3,
  '⅔': 2 / 3,
  '¼': 0.25,
  '¾': 0.75,
};

export interface ParsedLine {
  value: number | null;
  rest: string;
  prefix: string;
}

export function parseLine(line: string): ParsedLine {
  const m = line.match(
    /^(\s*[-•*]?\s*)(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?\s*[½⅓⅔¼¾]|\d+(?:[.,]\d+)?|[½⅓⅔¼¾])(.*)$/,
  );
  if (!m) return { value: null, rest: line, prefix: '' };
  const [, prefix, token, rest] = m;
  let value: number;
  const t = token.trim();
  const mixed = t.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  const frac = t.match(/^(\d+)\/(\d+)$/);
  const uni = t.match(/^(\d+(?:[.,]\d+)?)?\s*([½⅓⅔¼¾])$/);
  if (mixed) value = Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);
  else if (frac) value = Number(frac[1]) / Number(frac[2]);
  else if (uni)
    value =
      Number((uni[1] ?? '0').replace(',', '.')) + UNICODE_FRACTIONS[uni[2]];
  else value = Number(t.replace(',', '.'));
  if (!Number.isFinite(value)) return { value: null, rest: line, prefix: '' };
  return { value, rest, prefix };
}

/** Arredonda de forma amigável para a cozinha. */
export function friendly(value: number): string {
  let r: number;
  if (value >= 100) r = Math.round(value / 5) * 5;
  else if (value >= 10) r = Math.round(value);
  else if (value >= 1) r = Math.round(value * 4) / 4;
  else r = Math.round(value * 100) / 100;
  return r.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
}

export function scaleRecipe(text: string, factor: number): string {
  if (!Number.isFinite(factor) || factor <= 0) return '';
  return text
    .split('\n')
    .map((line) => {
      const p = parseLine(line);
      if (p.value === null) return line;
      return `${p.prefix}${friendly(p.value * factor)}${p.rest}`;
    })
    .join('\n');
}
