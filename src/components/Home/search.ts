import type { ToolMeta } from '../../tools/catalog';

/** Minúsculas e sem acentos, para a busca casar "cafe" com "café". */
export const normalize = (text: string): string =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/** Todas as palavras da busca precisam aparecer em nome, descrição, slug ou keywords. */
export function matchesQuery(tool: ToolMeta, query: string): boolean {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const haystack = normalize(
    [
      tool.name,
      tool.description,
      tool.slug,
      tool.glyph,
      ...(tool.keywords ?? []),
    ].join(' '),
  );
  return words.every((word) => haystack.includes(word));
}
