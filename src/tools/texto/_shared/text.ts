/** Utilitários de texto compartilhados pelas ferramentas da categoria Texto. */

const WORD_RE = /[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+|(?<=\p{N})[.,]\p{N}+)*/gu;

/** Lista de palavras (letras e números, aceitando hífen e apóstrofo internos). */
export function words(text: string): string[] {
  return text.match(WORD_RE) ?? [];
}

/** Frases: trechos terminados em . ! ? … (ou fim do texto) que tenham ao menos uma palavra. */
export function sentences(text: string): string[] {
  const parts = text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?…]+["'”’)\]]?)\s+(?=\S)/u)
    .map((part) => part.trim())
    .filter((part) => words(part).length > 0);
  return parts;
}

/** Parágrafos: blocos separados por uma ou mais linhas em branco. */
export function paragraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p !== '');
}

const segmenter =
  typeof Intl !== 'undefined' && 'Segmenter' in Intl
    ? new Intl.Segmenter('pt-BR', { granularity: 'grapheme' })
    : null;

/** Conta caracteres como uma pessoa contaria (emoji composto = 1). */
export function graphemeCount(text: string): number {
  if (!segmenter) return Array.from(text).length;
  let count = 0;
  for (const _ of segmenter.segment(text)) count += 1;
  return count;
}

/** Bytes em UTF-8. */
export function utf8Bytes(text: string): number {
  return new TextEncoder().encode(text).length;
}

/** Remove acentos e diacríticos (ç vira c). */
export function stripAccents(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '');
}

/** Minutos para ler um texto de `wordCount` palavras a `wpm` palavras por minuto. */
export function minutesFor(wordCount: number, wpm: number): number {
  return wordCount / wpm;
}

/** "3 min 20 s", "45 s", "0 s". */
export function formatDuration(minutes: number): string {
  const totalSeconds = Math.round(minutes * 60);
  if (totalSeconds < 60) return `${totalSeconds} s`;
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) return `${h} h ${m} min`;
  return s ? `${m} min ${s} s` : `${m} min`;
}

/** Palavras muito comuns em português, ignoradas em rankings de frequência. */
export const STOPWORDS_PT = new Set(
  `a à ao aos as às até com como da das de dela dele deles do dos e é ela elas ele eles em entre era essa esse esta este eu foi há isso isto já lhe mais mas me mesmo meu minha muito na nas nem no nos nós num numa o os ou para pela pelas pelo pelos por qual quando que quem se sem seu sua são só também te tem tu um uma umas uns você vocês vos ser está estão ter tinha foram sua seus suas aquele aquela aquilo pra pro`.split(
    ' ',
  ),
);
