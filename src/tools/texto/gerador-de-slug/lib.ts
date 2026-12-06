import { stripAccents } from '../_shared/text';

/** Palavras curtas que podem sair do slug sem perder sentido. */
export const STOPWORDS = new Set(
  'a as o os e ou de da das do dos em na nas no nos um uma uns umas para pra por pelo pela pelos pelas com sem ao aos à às'.split(
    ' ',
  ),
);

export interface SlugOptions {
  separator?: '-' | '_' | '.';
  lowercase?: boolean;
  removeStopwords?: boolean;
  /** Tamanho máximo, cortando em fim de palavra. 0 = sem limite. */
  maxLength?: number;
}

export function slugify(text: string, options: SlugOptions = {}): string {
  const {
    separator = '-',
    lowercase = true,
    removeStopwords = false,
    maxLength = 0,
  } = options;
  let s = stripAccents(text)
    .replace(
      /[ßæœøł]/gi,
      (c) =>
        ({ ß: 'ss', æ: 'ae', œ: 'oe', ø: 'o', ł: 'l' })[c.toLowerCase()] ?? c,
    )
    .replace(/&/g, ' e ')
    .replace(/['’`]/g, '');
  if (lowercase) s = s.toLowerCase();
  let words = s.split(/[^A-Za-z0-9]+/).filter(Boolean);
  if (removeStopwords) {
    const filtered = words.filter((w) => !STOPWORDS.has(w.toLowerCase()));
    if (filtered.length) words = filtered;
  }
  let slug = words.join(separator);
  if (maxLength > 0 && slug.length > maxLength) {
    const cut = slug.slice(0, maxLength + 1);
    const at = cut.lastIndexOf(separator);
    slug = at > 0 ? cut.slice(0, at) : slug.slice(0, maxLength);
  }
  return slug;
}

/** Uma linha → um slug. Slugs repetidos ganham sufixo -2, -3… */
export function slugifyLines(
  text: string,
  options: SlugOptions = {},
  unique = true,
): string[] {
  const seen = new Map<string, number>();
  const sep = options.separator ?? '-';
  return text
    .split(/\r?\n/)
    .filter((line) => line.trim() !== '')
    .map((line) => {
      const slug = slugify(line, options);
      if (!unique || slug === '') return slug;
      const n = (seen.get(slug) ?? 0) + 1;
      seen.set(slug, n);
      return n === 1 ? slug : `${slug}${sep}${n}`;
    });
}
