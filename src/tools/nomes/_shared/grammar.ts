/** Pequenas regras de português usadas pelos geradores de nomes. */

export type Gender = 'm' | 'f';

export interface Noun {
  word: string;
  gender: Gender;
  plural: boolean;
}

/** Lê "lobos:mp", "coroa:f" ou "dragão" (masculino singular por padrão). */
export function noun(raw: string): Noun {
  const [word, flags = ''] = raw.split(':');
  return {
    word,
    gender: flags.includes('f') ? 'f' : 'm',
    plural: flags.includes('p'),
  };
}

/** Artigo definido: o, a, os, as. */
export const article = (n: Noun) =>
  `${n.gender === 'f' ? 'a' : 'o'}${n.plural ? 's' : ''}`;

/** Contração com "de": do, da, dos, das. */
export const ofThe = (n: Noun) => `d${article(n)}`;

/** Plural de adjetivos simples; locuções ("de raiz") ficam como estão. */
export function pluralizeAdjective(adj: string): string {
  if (adj.includes(' ')) return adj;
  if (/[aeiouáéíóú]$/.test(adj)) return `${adj}s`;
  if (adj.endsWith('vel')) return `${adj.slice(0, -3)}veis`;
  if (adj.endsWith('m')) return `${adj.slice(0, -1)}ns`;
  if (adj.endsWith('l')) return `${adj.slice(0, -1)}is`;
  return `${adj}es`;
}

/** Concorda um adjetivo [masculino, feminino] com o substantivo. */
export function agree(adj: [string, string], n: Noun): string {
  const base = n.gender === 'f' ? adj[1] : adj[0];
  return n.plural ? pluralizeAdjective(base) : base;
}

/** Remove acentos (útil para tags e nomes em ASCII). */
export const stripAccents = (text: string) =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '');
