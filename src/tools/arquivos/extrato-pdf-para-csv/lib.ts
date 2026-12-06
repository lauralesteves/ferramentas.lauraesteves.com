/** Reconstrução de linhas de texto de um PDF e leitura de transações de extrato. */

export interface TextPiece {
  page: number;
  x: number;
  /** Y no sistema do PDF (cresce para cima). */
  y: number;
  width: number;
  /** Altura aproximada da fonte. */
  height: number;
  str: string;
}

export interface Line {
  page: number;
  y: number;
  /** Blocos de texto separados por espaços largos (colunas). */
  cells: { x: number; text: string }[];
  text: string;
}

/**
 * Agrupa os pedaços de texto em linhas (mesma página, Y próximo) e, dentro
 * de cada linha, em células separadas por espaços grandes.
 */
export function buildLines(pieces: TextPiece[]): Line[] {
  const byPage = new Map<number, TextPiece[]>();
  for (const piece of pieces) {
    if (piece.str.trim() === '') continue;
    const list = byPage.get(piece.page) ?? [];
    list.push(piece);
    byPage.set(piece.page, list);
  }
  const lines: Line[] = [];
  for (const page of [...byPage.keys()].sort((a, b) => a - b)) {
    const list = (byPage.get(page) ?? []).sort(
      (a, b) => b.y - a.y || a.x - b.x,
    );
    const groups: TextPiece[][] = [];
    for (const piece of list) {
      const last = groups[groups.length - 1];
      const tolerance = Math.max(2, (piece.height || 10) * 0.45);
      if (last && Math.abs(last[0].y - piece.y) <= tolerance) last.push(piece);
      else groups.push([piece]);
    }
    for (const group of groups) {
      group.sort((a, b) => a.x - b.x);
      const cells: { x: number; text: string }[] = [];
      let prevEnd = Number.NEGATIVE_INFINITY;
      for (const piece of group) {
        const gap = piece.x - prevEnd;
        const size = piece.height || 10;
        const current = cells[cells.length - 1];
        if (current && gap < size * 1.2) {
          const space =
            gap > size * 0.15 && !current.text.endsWith(' ') ? ' ' : '';
          current.text += space + piece.str;
        } else {
          cells.push({ x: piece.x, text: piece.str });
        }
        prevEnd = Math.max(prevEnd, piece.x + piece.width);
      }
      for (const cell of cells)
        cell.text = cell.text.replace(/\s+/g, ' ').trim();
      const clean = cells.filter((cell) => cell.text !== '');
      lines.push({
        page,
        y: group[0].y,
        cells: clean,
        text: clean.map((cell) => cell.text).join('  '),
      });
    }
  }
  return lines;
}

const MONTHS: Record<string, number> = {
  jan: 1,
  fev: 2,
  mar: 3,
  abr: 4,
  mai: 5,
  jun: 6,
  jul: 7,
  ago: 8,
  set: 9,
  out: 10,
  nov: 11,
  dez: 12,
};

const MONTH_NAMES = 'jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez';
const DATE_RE = new RegExp(
  `^(\\d{1,2})(?:\\s*[/.-]\\s*(\\d{1,2}|${MONTH_NAMES})|\\s+(${MONTH_NAMES}))[a-zç]*\\.?(?:\\s*[/.-]\\s*(\\d{4}|\\d{2})|\\s+(\\d{4}))?(?=\\s|$)`,
  'i',
);

/** Lê uma data no começo do texto. Retorna dia, mês, ano (se houver) e o tamanho lido. */
export function matchDate(
  text: string,
): { day: number; month: number; year: number | null; length: number } | null {
  const m = text.trim().match(DATE_RE);
  if (!m) return null;
  const day = Number(m[1]);
  const monthText = m[2] ?? m[3];
  const month = /^\d+$/.test(monthText)
    ? Number(monthText)
    : MONTHS[monthText.toLowerCase()];
  if (!month || month > 12 || day < 1 || day > 31) return null;
  const yearText = m[4] ?? m[5];
  let year: number | null = null;
  if (yearText) {
    year = yearText.length === 2 ? 2000 + Number(yearText) : Number(yearText);
  }
  const lead = text.length - text.trimStart().length;
  return { day, month, year, length: lead + m[0].length };
}

const AMOUNT_RE =
  /(?<![\d,.])(\(?)(-\s*)?(?:R\$\s*)?(-\s*)?(\d{1,3}(?:\.\d{3})*|\d+),(\d{2})(?![\d,])(\)?)(-(?![\d\w])|\s*[DC](?![a-zà-ú\d]))?/gi;

export interface Amount {
  value: number;
  index: number;
  length: number;
}

/** Encontra valores no formato brasileiro: 1.234,56, -10,00, 10,00-, 10,00 D, (10,00). */
export function findAmounts(text: string): Amount[] {
  const out: Amount[] = [];
  for (const m of text.matchAll(AMOUNT_RE)) {
    const value = Number(`${m[4].replace(/\./g, '')}.${m[5]}`);
    const suffix = (m[7] ?? '').trim().toUpperCase();
    const negative =
      Boolean(m[2] || m[3]) ||
      (m[1] === '(' && m[6] === ')') ||
      suffix === '-' ||
      suffix === 'D';
    out.push({
      value: negative ? -value : value,
      index: m.index ?? 0,
      length: m[0].length,
    });
  }
  return out;
}

export interface Transaction {
  id: string;
  /** dd/mm/aaaa */
  date: string;
  description: string;
  amount: number;
  balance: number | null;
  page: number;
}

export interface ParseOptions {
  /** Ano usado quando a data não tem ano. */
  year: number;
  /** Repetir a data da transação anterior em linhas com valor e sem data. */
  inheritDate: boolean;
  /** Ignorar linhas de saldo (saldo anterior, saldo do dia…). */
  skipBalanceLines: boolean;
  /** Quando houver dois valores na linha, o último é o saldo. */
  lastIsBalance: boolean;
}

const BALANCE_LINE = /^(saldo|s a l d o|total|subtotal)\b/i;
const pad = (n: number) => String(n).padStart(2, '0');

/** Procura um ano de 4 dígitos no texto do extrato (cabeçalho, período). */
export function guessYear(lines: Line[], fallback: number): number {
  const counts = new Map<number, number>();
  for (const line of lines.slice(0, 400)) {
    for (const m of line.text.matchAll(/\b(19[89]\d|20\d{2})\b/g)) {
      const year = Number(m[1]);
      counts.set(year, (counts.get(year) ?? 0) + 1);
    }
  }
  let best = fallback;
  let bestCount = 0;
  for (const [year, count] of counts) {
    if (count > bestCount) {
      best = year;
      bestCount = count;
    }
  }
  return best;
}

/** Transforma linhas em transações: data, descrição, valor e saldo. */
export function parseTransactions(
  lines: Line[],
  options: ParseOptions,
): Transaction[] {
  const out: Transaction[] = [];
  let lastDate: string | null = null;
  let lastTx: Transaction | null = null;
  let lastPage = 0;
  let counter = 0;
  for (const line of lines) {
    if (line.page !== lastPage) {
      lastPage = line.page;
      lastTx = null;
    }
    let rest = line.text;
    const date = matchDate(rest);
    let dateText: string | null = null;
    if (date) {
      dateText = `${pad(date.day)}/${pad(date.month)}/${date.year ?? options.year}`;
      rest = rest.slice(date.length);
    }
    const amounts = findAmounts(rest);
    if (amounts.length === 0) {
      // Linha sem valor: continuação da descrição anterior.
      const extra = rest.trim();
      if (!date && lastTx && extra && !matchDate(extra) && extra.length < 80) {
        lastTx.description = `${lastTx.description} ${extra}`.trim();
      }
      if (date) lastDate = dateText;
      lastTx = null;
      continue;
    }
    const first = amounts[0];
    let description = rest.slice(0, first.index);
    // Texto entre valores (ex.: "D", documento) e depois deles entra na descrição se for longo.
    const after = rest
      .slice(
        amounts[amounts.length - 1].index + amounts[amounts.length - 1].length,
      )
      .trim();
    if (/[a-zà-ú]{3,}/i.test(after)) description = `${description} ${after}`;
    description = description
      .replace(/\s+/g, ' ')
      .replace(/^[\s\-–|]+|[\s\-–|]+$/g, '');
    const useDate = dateText ?? (options.inheritDate ? lastDate : null);
    if (dateText) lastDate = dateText;
    if (!useDate) continue;
    if (options.skipBalanceLines && BALANCE_LINE.test(description)) {
      lastTx = null;
      continue;
    }
    let amount = first.value;
    let balance: number | null = null;
    if (amounts.length >= 2 && options.lastIsBalance) {
      amount = amounts[amounts.length - 2].value;
      balance = amounts[amounts.length - 1].value;
    }
    counter += 1;
    const tx: Transaction = {
      id: `t${counter}`,
      date: useDate,
      description,
      amount,
      balance,
      page: line.page,
    };
    out.push(tx);
    lastTx = tx;
  }
  return out;
}

/** Valor para CSV: sem separador de milhar, vírgula decimal. */
export const csvAmount = (value: number | null): string =>
  value === null || !Number.isFinite(value)
    ? ''
    : value.toFixed(2).replace('.', ',');

/** CSV com ponto e vírgula, pronto para o Excel em português. */
export function transactionsToCsv(
  transactions: Transaction[],
  includeBalance: boolean,
): string {
  const quote = (value: string) =>
    /[;"\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
  const header = ['Data', 'Descrição', 'Valor'];
  if (includeBalance) header.push('Saldo');
  const rows = transactions.map((tx) => {
    const row = [tx.date, tx.description, csvAmount(tx.amount)];
    if (includeBalance) row.push(csvAmount(tx.balance));
    return row.map(quote).join(';');
  });
  return [header.join(';'), ...rows].join('\r\n');
}

/** Lê um valor digitado na tabela: "1.234,56", "-10", "10,00 D". */
export function parseAmountInput(text: string): number {
  const found = findAmounts(text.includes(',') ? text : `${text.trim()},00`);
  if (found.length === 1) return found[0].value;
  return Number.NaN;
}
