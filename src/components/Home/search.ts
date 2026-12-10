import { type CategoryId, type ToolMeta, tools } from '../../tools/catalog';

/** Minúsculas e sem acentos, para a busca casar "cafe" com "café". */
export const normalize = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

const splitWords = (query: string): string[] =>
  normalize(query).split(/\s+/).filter(Boolean);

/**
 * Peso de cada palavra da busca, do melhor para o pior lugar onde ela aparece:
 * começo do nome, começo de uma palavra do nome, meio do nome, keywords e,
 * por último, descrição, slug ou glifo.
 */
const WEIGHT = {
  nameStart: 50,
  nameWordStart: 40,
  inName: 30,
  keyword: 20,
  other: 10,
} as const;

interface Fields {
  name: string;
  nameWords: string[];
  keywords: string[];
  other: string;
}

const fieldsCache = new WeakMap<ToolMeta, Fields>();

function fieldsOf(tool: ToolMeta): Fields {
  let fields = fieldsCache.get(tool);
  if (!fields) {
    const name = normalize(tool.name);
    fields = {
      name,
      nameWords: name.split(/[\s\-/]+/).filter(Boolean),
      keywords: (tool.keywords ?? []).map(normalize),
      other: normalize(`${tool.description} ${tool.slug} ${tool.glyph}`),
    };
    fieldsCache.set(tool, fields);
  }
  return fields;
}

function wordScore(fields: Fields, word: string): number {
  if (fields.name.startsWith(word)) return WEIGHT.nameStart;
  if (fields.nameWords.some((part) => part.startsWith(word))) {
    return WEIGHT.nameWordStart;
  }
  if (fields.name.includes(word)) return WEIGHT.inName;
  if (fields.keywords.some((keyword) => keyword.includes(word))) {
    return WEIGHT.keyword;
  }
  if (fields.other.includes(word)) return WEIGHT.other;
  return 0;
}

/**
 * Pontuação da ferramenta para a busca. Todas as palavras precisam aparecer
 * em algum lugar (senão é 0); a nota soma o peso de cada palavra e dá um
 * bônus quando a frase inteira está no nome. Busca vazia vale 0.
 */
export function scoreTool(tool: ToolMeta, query: string): number {
  const words = splitWords(query);
  if (words.length === 0) return 0;
  const fields = fieldsOf(tool);
  let total = 0;
  for (const word of words) {
    const score = wordScore(fields, word);
    if (score === 0) return 0;
    total += score;
  }
  if (words.length > 1) {
    const phrase = words.join(' ');
    if (fields.name.startsWith(phrase)) total += WEIGHT.nameStart;
    else if (fields.name.includes(phrase)) total += WEIGHT.inName;
  }
  return total;
}

/** Todas as palavras da busca precisam aparecer em nome, descrição, slug, glifo ou keywords. */
export function matchesQuery(tool: ToolMeta, query: string): boolean {
  return splitWords(query).length === 0 || scoreTool(tool, query) > 0;
}

/**
 * Filtra e ordena pela pontuação. Empates (e a busca vazia) mantêm a ordem
 * da lista recebida, que é a ordem do catálogo.
 */
export function searchTools(list: ToolMeta[], query: string): ToolMeta[] {
  if (splitWords(query).length === 0) return list;
  return list
    .map((tool) => ({ tool, score: scoreTool(tool, query) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.tool);
}

/** Sugestões da busca da navbar: as `limit` melhores. Busca vazia não sugere nada. */
export function suggestTools(query: string, limit = 8): ToolMeta[] {
  if (splitWords(query).length === 0) return [];
  return searchTools(tools, query).slice(0, limit);
}

/** Quantas ferramentas da lista caem em cada categoria. */
export function countByCategory(
  list: ToolMeta[],
): Partial<Record<CategoryId, number>> {
  const counts: Partial<Record<CategoryId, number>> = {};
  for (const tool of list) {
    counts[tool.category] = (counts[tool.category] ?? 0) + 1;
  }
  return counts;
}
