import { parseCsv, toCsv } from '../_shared/csv';
import { graphemeCount, stripAccents } from '../_shared/text';

export interface PageInput {
  url: string;
  title: string;
  text: string;
}

export type InputFormat = 'linhas' | 'csv';

const HEADER_ALIASES: Record<keyof PageInput, string[]> = {
  url: ['url', 'link', 'endereco', 'pagina', 'slug'],
  title: ['titulo', 'title', 'nome', 'h1'],
  text: [
    'texto',
    'descricao',
    'description',
    'conteudo',
    'content',
    'resumo',
    'meta',
    'body',
  ],
};

const fromFields = (fields: string[]): PageInput => {
  const f = fields.map((x) => x.trim());
  if (f.length === 1) return { url: '', title: '', text: f[0] };
  if (f.length === 2) return { url: '', title: f[0], text: f[1] };
  return { url: f[0], title: f[1], text: f.slice(2).join(' ') };
};

/** Lê a entrada: "título | texto", "url | título | texto" ou CSV (com cabeçalho opcional). */
export function parsePages(input: string, format: InputFormat): PageInput[] {
  if (input.trim() === '') return [];
  if (format === 'linhas') {
    return input
      .split(/\r?\n/)
      .filter((l) => l.trim() !== '')
      .map((l) => fromFields(l.split(/\s*\|\s*|\t/)));
  }
  const rows = parseCsv(input.trim());
  if (!rows.length) return [];
  const header = rows[0].map((h) => stripAccents(h.trim().toLowerCase()));
  const index = (key: keyof PageInput) =>
    header.findIndex((h) => HEADER_ALIASES[key].includes(h));
  const idx = { url: index('url'), title: index('title'), text: index('text') };
  if (idx.text === -1) return rows.map(fromFields);
  return rows.slice(1).map((r) => ({
    url: idx.url >= 0 ? (r[idx.url] ?? '').trim() : '',
    title: idx.title >= 0 ? (r[idx.title] ?? '').trim() : '',
    text: (r[idx.text] ?? '').trim(),
  }));
}

/** Tira HTML, marcação Markdown e espaços repetidos. */
export function cleanText(text: string): string {
  return text
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`#>~]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Palavras que não devem terminar uma descrição cortada. */
const DANGLING = new Set(
  'a o as os e ou de da do das dos em na no nas nos um uma com para por pelo pela que se ao à sem sobre entre como mas'.split(
    ' ',
  ),
);

export interface TruncateOptions {
  maxChars: number;
  /** 0 = sem limite de palavras. */
  maxWords?: number;
  ellipsis?: boolean;
}

/**
 * Corta no limite sem quebrar palavras. Se houver um fim de frase depois de
 * 60% do limite, termina nele (sem reticências).
 */
export function truncate(
  text: string,
  { maxChars, maxWords = 0, ellipsis = true }: TruncateOptions,
): string {
  const clean = cleanText(text);
  const words = clean.split(' ').filter(Boolean);
  const fitsWords = !maxWords || words.length <= maxWords;
  if (graphemeCount(clean) <= maxChars && fitsWords) return clean;

  const suffix = ellipsis ? '…' : '';
  const budget = maxChars - suffix.length;
  const kept: string[] = [];
  let length = 0;
  for (const w of words) {
    const next = length + (kept.length ? 1 : 0) + graphemeCount(w);
    if (next > budget || (maxWords && kept.length >= maxWords)) break;
    kept.push(w);
    length = next;
  }
  if (kept.length === 0)
    return `${[...clean].slice(0, budget).join('')}${suffix}`;

  // Termina numa frase completa, se houver uma boa o bastante.
  for (let i = kept.length - 1; i >= 0; i -= 1) {
    if (/[.!?]$/.test(kept[i])) {
      const sentence = kept.slice(0, i + 1).join(' ');
      if (graphemeCount(sentence) >= maxChars * 0.6) return sentence;
      break;
    }
  }
  while (
    kept.length > 1 &&
    DANGLING.has(
      kept[kept.length - 1]
        .toLocaleLowerCase('pt-BR')
        .replace(/[^\p{L}]/gu, ''),
    )
  )
    kept.pop();
  return kept.join(' ').replace(/[\s,;:–—-]+$/u, '') + suffix;
}

export const MIN_GOOD = 70;
export const TITLE_MAX = 60;

export type Status = 'vazia' | 'curta' | 'boa' | 'longa';

export function statusFor(length: number, maxChars: number): Status {
  if (length === 0) return 'vazia';
  if (length < MIN_GOOD) return 'curta';
  if (length > maxChars) return 'longa';
  return 'boa';
}

export interface MetaRow extends PageInput {
  description: string;
  chars: number;
  words: number;
  status: Status;
  titleChars: number;
  titleTooLong: boolean;
  truncated: boolean;
}

export function buildRows(
  pages: PageInput[],
  options: TruncateOptions,
): MetaRow[] {
  return pages.map((page) => {
    const description = truncate(page.text, options);
    const chars = graphemeCount(description);
    const titleChars = graphemeCount(page.title);
    return {
      ...page,
      description,
      chars,
      words: description ? description.split(' ').length : 0,
      status: statusFor(chars, options.maxChars),
      titleChars,
      titleTooLong: titleChars > TITLE_MAX,
      truncated: description !== cleanText(page.text),
    };
  });
}

const STATUS_LABEL: Record<Status, string> = {
  vazia: 'vazia',
  curta: 'curta',
  boa: 'boa',
  longa: 'longa',
};

/** CSV para planilha (com BOM para o Excel reconhecer acentos). */
export function exportCsv(rows: MetaRow[], delimiter = ','): string {
  const table = [
    [
      'url',
      'titulo',
      'caracteres_titulo',
      'meta_descricao',
      'caracteres',
      'palavras',
      'situacao',
    ],
    ...rows.map((r) => [
      r.url,
      r.title,
      String(r.titleChars),
      r.description,
      String(r.chars),
      String(r.words),
      STATUS_LABEL[r.status],
    ]),
  ];
  return `﻿${toCsv(table, delimiter)}`;
}
