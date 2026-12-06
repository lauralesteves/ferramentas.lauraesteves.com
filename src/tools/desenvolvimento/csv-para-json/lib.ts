import { type Delimiter, detectDelimiter, parseCsv } from '../_shared/b-csv';

export interface CsvToJsonOptions {
  /** 'auto' detecta entre vírgula, ponto e vírgula, tabulação e barra. */
  delimiter: Delimiter | 'auto';
  header: boolean;
  /** Converte números, true/false e vazio (null). */
  inferTypes: boolean;
  /** Lê 1.234,56 como 1234.56. */
  brazilianNumbers: boolean;
  /** Recria objetos a partir de colunas com ponto (endereco.cidade). */
  nest: boolean;
  shape: 'objects' | 'arrays';
  trim: boolean;
  indent: number;
}

export const defaultOptions: CsvToJsonOptions = {
  delimiter: 'auto',
  header: true,
  inferTypes: true,
  brazilianNumbers: false,
  nest: false,
  shape: 'objects',
  trim: true,
  indent: 2,
};

const INTL_NUMBER = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/;
const BR_NUMBER = /^-?(?:0|[1-9]\d{0,2}(?:\.\d{3})+|[1-9]\d*)(?:,\d+)?$/;

/** Converte o texto de uma célula no tipo mais provável. Números com zero à esquerda (CEP, código) ficam como texto. */
export function inferValue(raw: string, brazilian: boolean): unknown {
  if (raw === '') return null;
  const lower = raw.toLowerCase();
  if (lower === 'true') return true;
  if (lower === 'false') return false;
  if (lower === 'null') return null;
  if (brazilian) {
    if (BR_NUMBER.test(raw)) {
      return Number(raw.replace(/\./g, '').replace(',', '.'));
    }
    return raw;
  }
  if (INTL_NUMBER.test(raw)) {
    const n = Number(raw);
    if (Number.isSafeInteger(n) || !/^-?\d+$/.test(raw)) return n;
  }
  return raw;
}

/** Garante nomes de coluna únicos e não vazios. */
export function uniqueHeaders(headers: string[]): string[] {
  const used = new Map<string, number>();
  return headers.map((h, i) => {
    const base = h.trim() || `coluna_${i + 1}`;
    const count = used.get(base) ?? 0;
    used.set(base, count + 1);
    return count ? `${base}_${count + 1}` : base;
  });
}

function setDeep(
  target: Record<string, unknown>,
  path: string,
  value: unknown,
) {
  const keys = path.split('.');
  let node: Record<string, unknown> = target;
  keys.forEach((key, i) => {
    if (i === keys.length - 1) {
      node[key] = value;
      return;
    }
    const next = node[key];
    if (typeof next !== 'object' || next === null) node[key] = {};
    node = node[key] as Record<string, unknown>;
  });
}

export interface CsvToJsonResult {
  json: string;
  delimiter: Delimiter;
  rows: string[][];
  records: number;
  columns: number;
  error?: string;
}

export function csvToJson(
  input: string,
  options: CsvToJsonOptions,
): CsvToJsonResult {
  const delimiter =
    options.delimiter === 'auto' ? detectDelimiter(input) : options.delimiter;
  const base = { json: '', delimiter, rows: [], records: 0, columns: 0 };
  if (!input.trim()) return base;
  const parsed = parseCsv(input, delimiter);
  const rows = options.trim
    ? parsed.rows.map((r) => r.map((c) => c.trim()))
    : parsed.rows;
  const convert = (cell: string) =>
    options.inferTypes ? inferValue(cell, options.brazilianNumbers) : cell;

  let data: unknown[];
  let columns = Math.max(0, ...rows.map((r) => r.length));
  if (options.header && options.shape === 'objects') {
    const headers = uniqueHeaders(rows[0] ?? []);
    columns = headers.length;
    data = rows.slice(1).map((row) => {
      const obj: Record<string, unknown> = {};
      headers.forEach((h, i) => {
        const value = convert(row[i] ?? '');
        if (options.nest && h.includes('.')) setDeep(obj, h, value);
        else obj[h] = value;
      });
      return obj;
    });
  } else {
    data = rows.map((row, i) =>
      options.header && i === 0 ? row : row.map(convert),
    );
  }
  const records =
    options.header && options.shape === 'objects'
      ? data.length
      : Math.max(0, rows.length - (options.header ? 1 : 0));
  return {
    json: JSON.stringify(data, null, options.indent || undefined),
    delimiter,
    rows,
    records,
    columns,
    error: parsed.error,
  };
}
