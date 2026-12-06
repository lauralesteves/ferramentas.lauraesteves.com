/** Leitura e escrita de CSV (RFC 4180), com aspas, quebras de linha e delimitador variável. */

export type Delimiter = ',' | ';' | '\t' | '|';

export const DELIMITERS: { value: Delimiter; label: string }[] = [
  { value: ',', label: 'Vírgula (,)' },
  { value: ';', label: 'Ponto e vírgula (;)' },
  { value: '\t', label: 'Tabulação' },
  { value: '|', label: 'Barra vertical (|)' },
];

export const delimiterName = (d: Delimiter): string =>
  DELIMITERS.find((item) => item.value === d)?.label ?? d;

export interface CsvParseResult {
  rows: string[][];
  /** Mensagem de erro quando há aspas sem fechar. */
  error?: string;
}

/** Lê CSV respeitando aspas duplas (com "" como escape) e quebras de linha dentro de aspas. */
export function parseCsv(input: string, delimiter: Delimiter): CsvParseResult {
  const text = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  let quoteStartLine = 0;
  let line = 1;
  let i = 0;
  const n = text.length;

  const endField = () => {
    row.push(field);
    field = '';
  };
  const endRow = () => {
    endField();
    rows.push(row);
    row = [];
  };

  while (i < n) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i += 1;
        continue;
      }
      if (ch === '\n') line += 1;
      field += ch;
      i += 1;
      continue;
    }
    if (ch === '"' && field.trim() === '') {
      field = '';
      inQuotes = true;
      quoteStartLine = line;
      i += 1;
      continue;
    }
    if (ch === delimiter) {
      endField();
      i += 1;
      continue;
    }
    if (ch === '\r' || ch === '\n') {
      endRow();
      line += 1;
      i += ch === '\r' && text[i + 1] === '\n' ? 2 : 1;
      continue;
    }
    field += ch;
    i += 1;
  }

  if (inQuotes) {
    endRow();
    return {
      rows,
      error: `Aspas abertas na linha ${quoteStartLine} e nunca fechadas.`,
    };
  }
  if (field !== '' || row.length > 0) endRow();

  // Remove linhas totalmente vazias (ex.: linha em branco no fim do arquivo).
  return {
    rows: rows.filter((r) => !(r.length === 1 && r[0] === '')),
  };
}

/** Conta delimitadores fora de aspas em cada uma das primeiras linhas. */
function countOutsideQuotes(text: string, delimiter: string): number[] {
  const counts: number[] = [];
  let current = 0;
  let inQuotes = false;
  for (let i = 0; i < text.length && counts.length < 20; i += 1) {
    const ch = text[i];
    if (ch === '"') inQuotes = !inQuotes;
    else if (!inQuotes && ch === delimiter) current += 1;
    else if (!inQuotes && ch === '\n') {
      counts.push(current);
      current = 0;
    }
  }
  if (current > 0 || counts.length === 0) counts.push(current);
  return counts;
}

/**
 * Detecta o delimitador olhando as primeiras linhas: ganha o que aparece de
 * forma mais consistente (mesma contagem em todas as linhas) e mais vezes.
 */
export function detectDelimiter(text: string): Delimiter {
  const sample = text.slice(0, 20000);
  let best: Delimiter = ',';
  let bestScore = 0;
  for (const { value } of DELIMITERS) {
    const counts = countOutsideQuotes(sample, value).filter(
      (_, idx, arr) => !(idx === arr.length - 1 && arr.length > 1),
    );
    const lines = counts.length ? counts : [0];
    const first = lines[0];
    if (first === 0) continue;
    const consistent = lines.filter((c) => c === first).length / lines.length;
    const score = first * consistent * consistent;
    if (score > bestScore) {
      bestScore = score;
      best = value;
    }
  }
  return best;
}

export interface StringifyOptions {
  delimiter: Delimiter;
  /** Coloca todos os campos entre aspas. */
  quoteAll?: boolean;
  lineEnding?: '\n' | '\r\n';
}

export function quoteField(
  value: string,
  delimiter: Delimiter,
  quoteAll = false,
): string {
  const needs =
    quoteAll ||
    value.includes(delimiter) ||
    value.includes('"') ||
    value.includes('\n') ||
    value.includes('\r') ||
    /^\s|\s$/.test(value);
  return needs ? `"${value.replace(/"/g, '""')}"` : value;
}

export function stringifyCsv(
  rows: string[][],
  { delimiter, quoteAll = false, lineEnding = '\n' }: StringifyOptions,
): string {
  return rows
    .map((row) =>
      row.map((cell) => quoteField(cell, delimiter, quoteAll)).join(delimiter),
    )
    .join(lineEnding);
}
