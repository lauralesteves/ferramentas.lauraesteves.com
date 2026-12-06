/** Leitura de intervalos de páginas no formato "1-3, 5, 8-10" (base 1). */

export type RangeResult =
  | { ok: true; ranges: number[][] }
  | { ok: false; error: string };

/**
 * Converte o texto em grupos de páginas (base 1). Aceita vírgula ou ponto e
 * vírgula como separador, hífen ou "a" entre limites e intervalo aberto
 * ("8-" vai até a última página). Intervalo invertido ("5-3") vira ordem
 * decrescente.
 */
export function parseRanges(input: string, total: number): RangeResult {
  const parts = input
    .split(/[,;]/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length === 0) {
    return { ok: false, error: 'Informe pelo menos uma página ou intervalo.' };
  }
  const ranges: number[][] = [];
  for (const part of parts) {
    const match = part.match(/^(\d+)?\s*(?:(-|–|a|até)\s*(\d+)?)?$/i);
    if (!match || (!match[1] && !match[3])) {
      return { ok: false, error: `Não entendi "${part}".` };
    }
    const hasDash = Boolean(match[2]);
    const start = match[1] ? Number(match[1]) : 1;
    const end = hasDash ? (match[3] ? Number(match[3]) : total) : start;
    for (const page of [start, end]) {
      if (page < 1 || page > total) {
        return {
          ok: false,
          error: `A página ${page} não existe (o PDF tem ${total} ${total === 1 ? 'página' : 'páginas'}).`,
        };
      }
    }
    const pages: number[] = [];
    const step = end >= start ? 1 : -1;
    for (let page = start; page !== end + step; page += step) pages.push(page);
    ranges.push(pages);
  }
  return { ok: true, ranges };
}

/** Lista de páginas sem repetição, na ordem em que aparecem. */
export function flattenRanges(ranges: number[][]): number[] {
  const seen = new Set<number>();
  const out: number[] = [];
  for (const range of ranges) {
    for (const page of range) {
      if (!seen.has(page)) {
        seen.add(page);
        out.push(page);
      }
    }
  }
  return out;
}

/** Descrição curta de uma lista de páginas: [1,2,3,5] → "1-3, 5". */
export function describePages(pages: number[]): string {
  const parts: string[] = [];
  let i = 0;
  while (i < pages.length) {
    let j = i;
    while (j + 1 < pages.length && pages[j + 1] === pages[j] + 1) j += 1;
    parts.push(j > i ? `${pages[i]}-${pages[j]}` : String(pages[i]));
    i = j + 1;
  }
  return parts.join(', ');
}
