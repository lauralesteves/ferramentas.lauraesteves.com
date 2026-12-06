import { stripAccents } from '../_shared/text';

export type SortOrder = 'original' | 'asc' | 'desc' | 'length';

export interface DedupeOptions {
  ignoreCase?: boolean;
  ignoreAccents?: boolean;
  trim?: boolean;
  removeEmpty?: boolean;
  keep?: 'first' | 'last';
  sort?: SortOrder;
}

export interface Duplicate {
  line: string;
  count: number;
}

export interface DedupeResult {
  lines: string[];
  total: number;
  removed: number;
  duplicates: Duplicate[];
}

const collator = new Intl.Collator('pt-BR', {
  sensitivity: 'base',
  numeric: true,
});

export function dedupe(
  text: string,
  options: DedupeOptions = {},
): DedupeResult {
  const {
    ignoreCase = false,
    ignoreAccents = false,
    trim = true,
    removeEmpty = true,
    keep = 'first',
    sort = 'original',
  } = options;
  const input = text === '' ? [] : text.split(/\r?\n/);
  const key = (line: string) => {
    let k = trim ? line.trim() : line;
    if (ignoreCase) k = k.toLocaleLowerCase('pt-BR');
    if (ignoreAccents) k = stripAccents(k);
    return k;
  };

  const counts = new Map<
    string,
    { line: string; count: number; index: number }
  >();
  input.forEach((raw, index) => {
    const line = trim ? raw.trim() : raw;
    if (removeEmpty && line.trim() === '') return;
    const k = key(raw);
    const entry = counts.get(k);
    if (!entry) counts.set(k, { line, count: 1, index });
    else {
      entry.count += 1;
      if (keep === 'last') {
        entry.line = line;
        entry.index = index;
      }
    }
  });

  const kept = [...counts.values()].sort((a, b) => a.index - b.index);
  let lines = kept.map((e) => e.line);
  if (sort === 'asc') lines = [...lines].sort(collator.compare);
  else if (sort === 'desc')
    lines = [...lines].sort((a, b) => collator.compare(b, a));
  else if (sort === 'length')
    lines = [...lines].sort(
      (a, b) => a.length - b.length || collator.compare(a, b),
    );

  return {
    lines,
    total: input.length,
    removed: input.length - lines.length,
    duplicates: kept
      .filter((e) => e.count > 1)
      .map((e) => ({ line: e.line, count: e.count }))
      .sort((a, b) => b.count - a.count),
  };
}
