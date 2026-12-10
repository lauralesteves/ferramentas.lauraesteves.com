/** Utilitários de texto do verificador (mesmas regras da busca da home e do Contador de palavras). */

const WORD_RE = /[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+|(?<=\p{N})[.,]\p{N}+)*/gu;

/** Lista de palavras (letras e números, aceitando hífen e apóstrofo internos). */
export function words(text: string): string[] {
  return text.match(WORD_RE) ?? [];
}

/** Minúsculas e sem acentos, para a palavra-chave casar "cafe" com "café". */
export const normalize = (text: string): string =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
