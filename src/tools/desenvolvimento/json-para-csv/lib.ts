import { type Delimiter, stringifyCsv } from '../_shared/b-csv';

export type ArrayMode = 'index' | 'json' | 'join';

export interface JsonToCsvOptions {
  delimiter: Delimiter;
  header: boolean;
  quoteAll: boolean;
  /** Como representar listas: colunas a.0, a.1 / texto JSON / itens unidos por " | ". */
  arrays: ArrayMode;
  /** Escreve números com vírgula decimal (1234,5), útil para Excel em pt-BR. */
  decimalComma: boolean;
  lineEnding: '\n' | '\r\n';
}

export const defaultOptions: JsonToCsvOptions = {
  delimiter: ',',
  header: true,
  quoteAll: false,
  arrays: 'index',
  decimalComma: false,
  lineEnding: '\n',
};

type Flat = Map<string, unknown>;

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Achata objetos aninhados em chaves com ponto (endereco.cidade). */
export function flatten(
  value: unknown,
  arrays: ArrayMode,
  prefix = '',
  out: Flat = new Map(),
): Flat {
  if (isPlainObject(value)) {
    const entries = Object.entries(value);
    if (!entries.length && prefix) out.set(prefix, '');
    for (const [key, child] of entries) {
      flatten(child, arrays, prefix ? `${prefix}.${key}` : key, out);
    }
    return out;
  }
  if (Array.isArray(value)) {
    if (arrays === 'json') {
      out.set(prefix || 'valor', JSON.stringify(value));
    } else if (
      arrays === 'join' &&
      value.every((v) => !isPlainObject(v) && !Array.isArray(v))
    ) {
      out.set(
        prefix || 'valor',
        value.map((v) => (v === null ? '' : String(v))).join(' | '),
      );
    } else {
      if (!value.length && prefix) out.set(prefix, '');
      value.forEach((child, i) => {
        flatten(child, arrays, prefix ? `${prefix}.${i}` : String(i), out);
      });
    }
    return out;
  }
  out.set(prefix || 'valor', value);
  return out;
}

export function formatCell(value: unknown, decimalComma: boolean): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') {
    const text = String(value);
    return decimalComma ? text.replace('.', ',') : text;
  }
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

export interface JsonToCsvResult {
  csv: string;
  rows: string[][];
  columns: string[];
  records: number;
  error?: string;
}

export function jsonToCsv(
  input: string,
  options: JsonToCsvOptions,
): JsonToCsvResult {
  const empty = { csv: '', rows: [], columns: [], records: 0 };
  if (!input.trim()) return empty;
  let data: unknown;
  try {
    data = JSON.parse(input);
  } catch (error) {
    return { ...empty, error: `JSON inválido: ${(error as Error).message}` };
  }
  // Aceita {"dados": [...]} quando há uma única lista no objeto raiz.
  if (isPlainObject(data)) {
    const lists = Object.values(data).filter(Array.isArray);
    if (lists.length === 1 && Object.keys(data).length === 1) data = lists[0];
  }
  const records = Array.isArray(data) ? data : [data];
  const flats = records.map((r) => flatten(r, options.arrays));
  const columns: string[] = [];
  const seen = new Set<string>();
  for (const flat of flats) {
    for (const key of flat.keys()) {
      if (!seen.has(key)) {
        seen.add(key);
        columns.push(key);
      }
    }
  }
  const body = flats.map((flat) =>
    columns.map((c) => formatCell(flat.get(c), options.decimalComma)),
  );
  const rows = options.header ? [columns, ...body] : body;
  const csv = stringifyCsv(rows, {
    delimiter: options.delimiter,
    quoteAll: options.quoteAll,
    lineEnding: options.lineEnding,
  });
  return { csv, rows, columns, records: records.length };
}
