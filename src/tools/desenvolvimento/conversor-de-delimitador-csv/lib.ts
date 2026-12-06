import {
  type Delimiter,
  detectDelimiter,
  parseCsv,
  stringifyCsv,
} from '../_shared/b-csv';

export type DecimalMode = 'keep' | 'toDot' | 'toComma';

export interface ConvertOptions {
  from: Delimiter | 'auto';
  to: Delimiter;
  quoteAll: boolean;
  lineEnding: '\n' | '\r\n';
  /** Converte a vírgula decimal dos números (12,50 ↔ 12.50). */
  decimal: DecimalMode;
}

const BR_NUMBER = /^-?\d{1,3}(?:\.\d{3})*,\d+$|^-?\d+,\d+$/;
const INTL_NUMBER = /^-?\d{1,3}(?:,\d{3})*\.\d+$|^-?\d+\.\d+$/;

/** Troca o separador decimal de um número, mantendo textos intactos. */
export function convertDecimal(cell: string, mode: DecimalMode): string {
  const value = cell.trim();
  if (mode === 'toDot' && BR_NUMBER.test(value)) {
    return value.replace(/\./g, '').replace(',', '.');
  }
  if (mode === 'toComma' && INTL_NUMBER.test(value)) {
    return value.replace(/,/g, '').replace('.', ',');
  }
  return cell;
}

export interface ConvertResult {
  output: string;
  from: Delimiter;
  rows: string[][];
  columns: number;
  /** Linhas com número de colunas diferente do cabeçalho (1 = primeira linha). */
  ragged: number[];
  error?: string;
}

export function convertDelimiter(
  input: string,
  options: ConvertOptions,
): ConvertResult {
  const from = options.from === 'auto' ? detectDelimiter(input) : options.from;
  if (!input.trim())
    return { output: '', from, rows: [], columns: 0, ragged: [] };
  const parsed = parseCsv(input, from);
  const rows =
    options.decimal === 'keep'
      ? parsed.rows
      : parsed.rows.map((r) =>
          r.map((c) => convertDecimal(c, options.decimal)),
        );
  const columns = rows[0]?.length ?? 0;
  const ragged = rows
    .map((r, i) => (r.length !== columns ? i + 1 : 0))
    .filter(Boolean);
  return {
    output: stringifyCsv(rows, {
      delimiter: options.to,
      quoteAll: options.quoteAll,
      lineEnding: options.lineEnding,
    }),
    from,
    rows,
    columns,
    ragged,
    error: parsed.error,
  };
}
