import { parseCsv } from '../_shared/csv';
import { graphemeCount } from '../_shared/text';

export type Align = 'none' | 'left' | 'center' | 'right';

const escapeCell = (cell: string) =>
  cell.trim().replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>');

/** Deixa todas as linhas com o mesmo número de colunas. */
export function normalize(rows: string[][]): string[][] {
  const cols = Math.max(1, ...rows.map((r) => r.length));
  return rows.map((r) => Array.from({ length: cols }, (_, i) => r[i] ?? ''));
}

function separator(align: Align, width: number): string {
  const w = Math.max(3, width);
  switch (align) {
    case 'left':
      return `:${'-'.repeat(w - 1)}`;
    case 'right':
      return `${'-'.repeat(w - 1)}:`;
    case 'center':
      return `:${'-'.repeat(w - 2)}:`;
    default:
      return '-'.repeat(w);
  }
}

function pad(text: string, width: number, align: Align): string {
  const gap = width - graphemeCount(text);
  if (gap <= 0) return text;
  if (align === 'right') return ' '.repeat(gap) + text;
  if (align === 'center') {
    const left = Math.floor(gap / 2);
    return ' '.repeat(left) + text + ' '.repeat(gap - left);
  }
  return text + ' '.repeat(gap);
}

/** Matriz (primeira linha = cabeçalho) → tabela Markdown (GFM). */
export function toMarkdownTable(
  rows: string[][],
  aligns: Align[] = [],
  pretty = true,
): string {
  if (rows.length === 0) return '';
  const table = normalize(rows).map((r) => r.map(escapeCell));
  const cols = table[0].length;
  const al = Array.from({ length: cols }, (_, i) => aligns[i] ?? 'none');
  const widths = Array.from({ length: cols }, (_, c) =>
    pretty ? Math.max(3, ...table.map((r) => graphemeCount(r[c]))) : 3,
  );
  const line = (cells: string[]) =>
    `| ${cells.map((cell, c) => (pretty ? pad(cell, widths[c], al[c]) : cell)).join(' | ')} |`;
  const [header, ...body] = table;
  return [
    line(header),
    `| ${al.map((a, c) => separator(a, widths[c])).join(' | ')} |`,
    ...body.map(line),
  ].join('\n');
}

const splitRow = (line: string) =>
  line
    .trim()
    .replace(/^\|/, '')
    .replace(/(?<!\\)\|$/, '')
    .split(/(?<!\\)\|/)
    .map((c) =>
      c
        .trim()
        .replace(/\\\|/g, '|')
        .replace(/<br\s*\/?>/gi, '\n'),
    );

/** Lê uma tabela Markdown de volta para matriz + alinhamentos. */
export function parseMarkdownTable(
  text: string,
): { rows: string[][]; aligns: Align[] } | null {
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== '');
  if (lines.length < 2 || !lines[0].includes('|')) return null;
  const sep = splitRow(lines[1]);
  if (!sep.every((c) => /^:?-{1,}:?$/.test(c))) return null;
  const aligns: Align[] = sep.map((c) =>
    c.startsWith(':') && c.endsWith(':')
      ? 'center'
      : c.endsWith(':')
        ? 'right'
        : c.startsWith(':')
          ? 'left'
          : 'none',
  );
  const rows = [splitRow(lines[0]), ...lines.slice(2).map(splitRow)];
  return { rows: normalize(rows), aligns };
}

/** Importa Markdown, CSV ou TSV colado. */
export function importTable(
  text: string,
): { rows: string[][]; aligns: Align[] } | null {
  if (text.trim() === '') return null;
  const md = parseMarkdownTable(text);
  if (md) return md;
  const rows = parseCsv(text.trim());
  if (!rows.length) return null;
  return { rows: normalize(rows), aligns: [] };
}
