import { stripAccents } from '../_shared/text';

const L = 'pt-BR';
const up = (s: string) => s.toLocaleUpperCase(L);
const low = (s: string) => s.toLocaleLowerCase(L);
const cap = (s: string) => up(s.charAt(0)) + low(s.slice(1));

/** Palavras que ficam minúsculas no meio de títulos. */
const SMALL_WORDS = new Set(
  'a à ao aos as às com da das de do dos e em na nas no nos o os ou para pela pelas pelo pelos por sem sob sobre um uma umas uns'.split(
    ' ',
  ),
);

export const upper = up;
export const lower = low;

/** Primeira letra de cada frase em maiúscula, o resto minúsculo. */
export function sentenceCase(text: string): string {
  return low(text).replace(
    /(^|[.!?…]\s+|\n\s*)(\p{L})/gu,
    (_, before: string, letter: string) => before + up(letter),
  );
}

/** Toda palavra com inicial maiúscula. */
export function capitalizeWords(text: string): string {
  return low(text).replace(
    /(^|[^\p{L}\p{N}'’])(\p{L})/gu,
    (_, b: string, l: string) => b + up(l),
  );
}

/** Estilo título em português: preposições, artigos e conjunções curtas ficam minúsculos. */
export function titleCase(text: string): string {
  return text
    .split(/(\s+)/)
    .map((token, i, all) => {
      if (/^\s+$/.test(token) || token === '') return token;
      const lowerToken = low(token);
      const isFirst = all.slice(0, i).every((t) => /^\s*$/.test(t));
      const afterBreak = /[:.!?—–]$/.test(all[i - 2] ?? '');
      if (!isFirst && !afterBreak && SMALL_WORDS.has(lowerToken))
        return lowerToken;
      return lowerToken
        .split('-')
        .map((part) => part.replace(/\p{L}/u, (l) => up(l)))
        .join('-');
    })
    .join('');
}

/** Troca maiúsculas por minúsculas e vice-versa. */
export function invertCase(text: string): string {
  return [...text].map((c) => (c === up(c) ? low(c) : up(c))).join('');
}

/** aLtErNa As LeTrAs. */
export function alternateCase(text: string): string {
  let i = 0;
  return [...text]
    .map((c) => {
      if (!/\p{L}/u.test(c)) return c;
      i += 1;
      return i % 2 === 0 ? up(c) : low(c);
    })
    .join('');
}

/** Quebra em palavras para nomes de código: sem acentos, separando camelCase. */
export function codeWords(text: string): string[] {
  return stripAccents(text)
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .split(/[^A-Za-z\d]+/)
    .filter(Boolean)
    .map((w) => w.toLowerCase());
}

export const camelCase = (text: string) =>
  codeWords(text)
    .map((w, i) => (i === 0 ? w : cap(w)))
    .join('');
export const pascalCase = (text: string) => codeWords(text).map(cap).join('');
export const snakeCase = (text: string) => codeWords(text).join('_');
export const kebabCase = (text: string) => codeWords(text).join('-');
export const constantCase = (text: string) =>
  codeWords(text).join('_').toUpperCase();
export const dotCase = (text: string) => codeWords(text).join('.');

export interface Conversion {
  id: string;
  label: string;
  convert: (text: string) => string;
  /** Aplicar linha por linha (útil para listas de nomes de variáveis). */
  perLine?: boolean;
}

const perLine = (fn: (s: string) => string) => (text: string) =>
  text.split('\n').map(fn).join('\n');

export const CONVERSIONS: Conversion[] = [
  { id: 'upper', label: 'MAIÚSCULAS', convert: upper },
  { id: 'lower', label: 'minúsculas', convert: lower },
  { id: 'sentence', label: 'Primeira letra da frase', convert: sentenceCase },
  { id: 'title', label: 'Título (Estilo de Título)', convert: titleCase },
  {
    id: 'capitalize',
    label: 'Cada Palavra Maiúscula',
    convert: capitalizeWords,
  },
  { id: 'invert', label: 'iNVERTER cAIXA', convert: invertCase },
  { id: 'alternate', label: 'aLtErNaDo', convert: alternateCase },
  { id: 'camel', label: 'camelCase', convert: perLine(camelCase) },
  { id: 'pascal', label: 'PascalCase', convert: perLine(pascalCase) },
  { id: 'snake', label: 'snake_case', convert: perLine(snakeCase) },
  { id: 'kebab', label: 'kebab-case', convert: perLine(kebabCase) },
  { id: 'constant', label: 'CONSTANT_CASE', convert: perLine(constantCase) },
  { id: 'dot', label: 'dot.case', convert: perLine(dotCase) },
];
