/** Leitura e organização de CSV, sem dependências. */

export type Delimiter = ',' | ';' | '\t' | '|';
export const DELIMITERS: Delimiter[] = [',', ';', '\t', '|'];

/** Conta delimitadores fora de aspas em cada uma das primeiras linhas. */
function countPerLine(sample: string, delimiter: string): number[] {
  const counts: number[] = [];
  let count = 0;
  let quoted = false;
  for (let i = 0; i < sample.length; i += 1) {
    const ch = sample[i];
    if (ch === '"') quoted = !quoted;
    else if (!quoted && ch === delimiter) count += 1;
    else if (!quoted && ch === '\n') {
      counts.push(count);
      count = 0;
    }
  }
  if (count > 0) counts.push(count);
  return counts;
}

/**
 * Escolhe o delimitador mais consistente entre as primeiras linhas: o que
 * aparece em todas, o mesmo número de vezes, e mais vezes.
 */
export function detectDelimiter(text: string): Delimiter {
  const sample = text.slice(0, 64 * 1024).replace(/\r\n?/g, '\n');
  const lines = sample.split('\n');
  // Descarta a última linha da amostra, que pode estar cortada no meio.
  const complete = lines.length > 1 ? lines.slice(0, -1) : lines;
  const head = `${complete.slice(0, 20).join('\n')}\n`;
  let best: Delimiter = ',';
  let bestScore = -1;
  for (const delimiter of DELIMITERS) {
    const counts = countPerLine(head, delimiter);
    const first = counts[0] ?? 0;
    if (first === 0) continue;
    const consistent = counts.filter((c) => c === first).length / counts.length;
    const score = consistent * 1000 + first;
    if (score > bestScore) {
      bestScore = score;
      best = delimiter;
    }
  }
  return best;
}

/** CSV conforme a RFC 4180: aspas duplas, aspas escapadas e quebras dentro de campos. */
export function parseCsv(text: string, delimiter: Delimiter): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  let i = text.charCodeAt(0) === 0xfeff ? 1 : 0;
  const n = text.length;
  while (i < n) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        quoted = false;
        i += 1;
        continue;
      }
      field += ch;
      i += 1;
      continue;
    }
    if (ch === '"' && field === '') {
      quoted = true;
    } else if (ch === delimiter) {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      if (ch === '\r' && text[i + 1] === '\n') i += 1;
    } else {
      field += ch;
    }
    i += 1;
  }
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  // Remove linhas totalmente vazias (comuns no fim do arquivo).
  return rows.filter((r) => r.length > 1 || r[0] !== '');
}

/**
 * Lê números em pt-BR ("1.234,56", "R$ -10,00", "12%") e, se `decimalComma`
 * for falso, também no formato com ponto decimal ("1,234.56").
 */
export function parseLocaleNumber(raw: string, decimalComma = true): number {
  let s = raw.trim();
  if (s === '') return Number.NaN;
  let negative = false;
  if (/^\(.*\)$/.test(s)) {
    negative = true;
    s = s.slice(1, -1);
  }
  s = s.replace(/^R\$\s*/i, '').replace(/\s|%/g, '');
  if (s.startsWith('-')) {
    negative = !negative;
    s = s.slice(1);
  } else if (s.endsWith('-')) {
    negative = !negative;
    s = s.slice(0, -1);
  }
  s = s.replace(/^R\$/i, '');
  if (!/^[\d.,]+$/.test(s) || !/\d/.test(s)) return Number.NaN;
  const lastComma = s.lastIndexOf(',');
  const lastDot = s.lastIndexOf('.');
  let normalized: string;
  if (lastComma >= 0 && lastDot >= 0) {
    normalized =
      lastComma > lastDot
        ? s.replace(/\./g, '').replace(',', '.')
        : s.replace(/,/g, '');
  } else if (lastComma >= 0) {
    if (!decimalComma && /^\d{1,3}(,\d{3})+$/.test(s)) {
      normalized = s.replace(/,/g, '');
    } else if ((s.match(/,/g) ?? []).length > 1) {
      return Number.NaN;
    } else {
      normalized = s.replace(',', '.');
    }
  } else if (lastDot >= 0) {
    const dots = (s.match(/\./g) ?? []).length;
    if (dots > 1 || (decimalComma && /^\d{1,3}\.\d{3}$/.test(s))) {
      if (!/^\d{1,3}(\.\d{3})+$/.test(s)) return Number.NaN;
      normalized = s.replace(/\./g, '');
    } else {
      normalized = s;
    }
  } else {
    normalized = s;
  }
  const value = Number(normalized);
  if (!Number.isFinite(value)) return Number.NaN;
  return negative ? -value : value;
}

/** Datas dd/mm/aaaa (com hora opcional) ou aaaa-mm-dd. Retorna ms ou NaN. */
export function parseDate(raw: string): number {
  const s = raw.trim();
  let m = s.match(
    /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/,
  );
  if (m) {
    const year = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    const month = Number(m[2]);
    const day = Number(m[1]);
    if (month < 1 || month > 12 || day < 1 || day > 31) return Number.NaN;
    return Date.UTC(
      year,
      month - 1,
      day,
      Number(m[4] ?? 0),
      Number(m[5] ?? 0),
      Number(m[6] ?? 0),
    );
  }
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (m) {
    return Date.UTC(
      Number(m[1]),
      Number(m[2]) - 1,
      Number(m[3]),
      Number(m[4] ?? 0),
      Number(m[5] ?? 0),
      Number(m[6] ?? 0),
    );
  }
  return Number.NaN;
}

export type ColumnType = 'numero' | 'data' | 'texto';

/** Tipo da coluna: número ou data se pelo menos 90% das células preenchidas couberem. */
export function detectColumnType(
  values: string[],
  decimalComma: boolean,
): ColumnType {
  let filled = 0;
  let numbers = 0;
  let dates = 0;
  const limit = Math.min(values.length, 2000);
  for (let i = 0; i < limit; i += 1) {
    const v = values[i]?.trim() ?? '';
    if (v === '') continue;
    filled += 1;
    if (!Number.isNaN(parseDate(v))) dates += 1;
    else if (!Number.isNaN(parseLocaleNumber(v, decimalComma))) numbers += 1;
  }
  if (filled === 0) return 'texto';
  if (dates / filled >= 0.9) return 'data';
  if (numbers / filled >= 0.9) return 'numero';
  return 'texto';
}

/**
 * A primeira linha é cabeçalho se nenhuma célula dela for número/data
 * enquanto alguma coluna abaixo é, ou se todos os nomes forem únicos e não vazios.
 */
export function detectHeader(rows: string[][], decimalComma: boolean): boolean {
  if (rows.length < 2) return true;
  const [first, ...rest] = rows;
  const sample = rest.slice(0, 200);
  const looksTyped = (v: string) =>
    v.trim() !== '' &&
    (!Number.isNaN(parseLocaleNumber(v, decimalComma)) ||
      !Number.isNaN(parseDate(v)));
  if (first.some(looksTyped)) return false;
  for (let col = 0; col < first.length; col += 1) {
    const type = detectColumnType(
      sample.map((r) => r[col] ?? ''),
      decimalComma,
    );
    if (type !== 'texto') return true;
  }
  const names = first.map((v) => v.trim());
  return names.every((v) => v !== '') && new Set(names).size === names.length;
}

/** Normaliza para busca sem acento e sem diferenciar maiúsculas. */
export function normalizeSearch(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export interface Table {
  headers: string[];
  rows: string[][];
  types: ColumnType[];
}

/** Monta a tabela final: cabeçalho, linhas com o mesmo número de colunas e tipos. */
export function buildTable(
  raw: string[][],
  hasHeader: boolean,
  decimalComma: boolean,
): Table {
  const width = raw.reduce((max, r) => Math.max(max, r.length), 0);
  const body = hasHeader ? raw.slice(1) : raw;
  const headers = Array.from({ length: width }, (_, i) => {
    const name = hasHeader ? (raw[0]?.[i] ?? '').trim() : '';
    return name || `Coluna ${i + 1}`;
  });
  const rows = body.map((r) =>
    r.length === width
      ? r
      : [...r, ...Array.from({ length: width - r.length }, () => '')],
  );
  const types = headers.map((_, col) =>
    detectColumnType(
      rows.map((r) => r[col]),
      decimalComma,
    ),
  );
  return { headers, rows, types };
}

/** Índices das linhas que contêm o termo (em todas as colunas ou em uma). */
export function filterRows(
  rows: string[][],
  query: string,
  column: number | null,
): number[] {
  const q = normalizeSearch(query.trim());
  const out: number[] = [];
  for (let i = 0; i < rows.length; i += 1) {
    if (q === '') {
      out.push(i);
      continue;
    }
    const row = rows[i];
    const hit =
      column === null
        ? row.some((cell) => normalizeSearch(cell).includes(q))
        : normalizeSearch(row[column] ?? '').includes(q);
    if (hit) out.push(i);
  }
  return out;
}

const collator = new Intl.Collator('pt-BR', {
  numeric: true,
  sensitivity: 'base',
});

/** Ordena índices de linha por uma coluna. Vazios sempre no fim. */
export function sortIndices(
  indices: number[],
  rows: string[][],
  column: number,
  type: ColumnType,
  direction: 'asc' | 'desc',
  decimalComma: boolean,
): number[] {
  const sign = direction === 'asc' ? 1 : -1;
  const key = (value: string): number =>
    type === 'numero'
      ? parseLocaleNumber(value, decimalComma)
      : type === 'data'
        ? parseDate(value)
        : Number.NaN;
  const keyed = indices.map((index) => {
    const value = rows[index][column] ?? '';
    return { index, value, key: key(value) };
  });
  keyed.sort((a, b) => {
    const aEmpty = a.value.trim() === '';
    const bEmpty = b.value.trim() === '';
    if (aEmpty || bEmpty)
      return aEmpty === bEmpty ? a.index - b.index : aEmpty ? 1 : -1;
    if (type !== 'texto') {
      const aNaN = Number.isNaN(a.key);
      const bNaN = Number.isNaN(b.key);
      if (!aNaN && !bNaN && a.key !== b.key) return (a.key - b.key) * sign;
      if (aNaN !== bNaN) return aNaN ? 1 : -1;
    }
    const cmp = collator.compare(a.value, b.value);
    return cmp !== 0 ? cmp * sign : a.index - b.index;
  });
  return keyed.map((k) => k.index);
}

/** Gera CSV a partir de linhas, com aspas só quando necessário. */
export function toCsv(rows: string[][], delimiter: Delimiter): string {
  const quote = (value: string) =>
    /["\n\r]/.test(value) || value.includes(delimiter)
      ? `"${value.replace(/"/g, '""')}"`
      : value;
  return rows.map((r) => r.map(quote).join(delimiter)).join('\r\n');
}

/** Decodifica bytes como UTF-8; se aparecerem caracteres inválidos, tenta Windows-1252. */
export function decodeText(
  bytes: Uint8Array,
  encoding: 'auto' | 'utf-8' | 'windows-1252' = 'auto',
): { text: string; encoding: 'utf-8' | 'windows-1252' } {
  if (encoding !== 'auto') {
    return { text: new TextDecoder(encoding).decode(bytes), encoding };
  }
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return { text, encoding: 'utf-8' };
  } catch {
    return {
      text: new TextDecoder('windows-1252').decode(bytes),
      encoding: 'windows-1252',
    };
  }
}

/** Decide se os números do arquivo usam vírgula decimal (padrão brasileiro). */
export function detectDecimalComma(rows: string[][]): boolean {
  let comma = 0;
  let dot = 0;
  const limit = Math.min(rows.length, 500);
  for (let i = 0; i < limit; i += 1) {
    for (const cell of rows[i]) {
      const v = cell.trim().replace(/^R\$\s*/i, '');
      if (/^-?[\d.]*\d,\d+$/.test(v)) comma += 1;
      else if (/^-?[\d,]*\d\.\d{1,2}$|^-?\d+\.\d{4,}$/.test(v)) dot += 1;
    }
  }
  return comma >= dot;
}
