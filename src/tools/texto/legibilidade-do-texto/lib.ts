import { paragraphs, sentences, words } from '../_shared/text';

const VOWELS = 'aeiouáéíóúâêôãõàüy';
const isVowel = (c: string) => VOWELS.includes(c);

/** Duas vogais vizinhas que ficam na mesma sílaba (ditongo). */
function joins(prev: string, cur: string): boolean {
  // Ditongo decrescente: vogal + i/u átonos (pai, céu, muito, partiu).
  if ((cur === 'i' || cur === 'u') && prev !== cur) return true;
  // Ditongos nasais: mãe, pão, põe.
  if ((prev === 'ã' || prev === 'õ') && (cur === 'e' || cur === 'o'))
    return true;
  return false;
}

/**
 * Conta sílabas de uma palavra em português por núcleos vocálicos, tratando
 * ditongos e o "u" de "qu"/"gu" antes de vogal. É uma aproximação: hiatos
 * como "ra-i-nha" e ditongos crescentes ("gló-ria") nem sempre batem com a
 * divisão silábica da gramática.
 */
export function countSyllables(word: string): number {
  const w = word
    .toLocaleLowerCase('pt-BR')
    .replace(/[^\p{L}]/gu, '')
    // "u" de qu/gu seguido de vogal funciona como semivogal (quando, água, guerra).
    .replace(/([qg])[uü](?=[aeioáéíóâêôãõ])/g, '$1w');
  let count = 0;
  let prev = '';
  for (const c of w) {
    if (!isVowel(c)) {
      prev = '';
      continue;
    }
    if (!prev || !joins(prev, c)) count += 1;
    prev = c;
  }
  return Math.max(count, w.length ? 1 : 0);
}

export interface Band {
  min: number;
  label: string;
  audience: string;
  color: 'green' | 'cyan' | 'amber' | 'danger';
}

/** Faixas de Martins et al. (1996) para o Flesch em português. */
export const BANDS: Band[] = [
  {
    min: 75,
    label: 'Muito fácil',
    audience: 'Leitores até o 5º ano do ensino fundamental.',
    color: 'green',
  },
  {
    min: 50,
    label: 'Fácil',
    audience: 'Leitores do 6º ao 9º ano do ensino fundamental.',
    color: 'cyan',
  },
  {
    min: 25,
    label: 'Difícil',
    audience: 'Leitores do ensino médio ou superior.',
    color: 'amber',
  },
  {
    min: -Infinity,
    label: 'Muito difícil',
    audience: 'Textos acadêmicos e especializados.',
    color: 'danger',
  },
];

export const bandFor = (score: number): Band =>
  BANDS.find((b) => score >= b.min) ?? BANDS[BANDS.length - 1];

/** Índice Flesch adaptado ao português (Martins et al., 1996). */
export function fleschPt(
  wordsPerSentence: number,
  syllablesPerWord: number,
): number {
  return 248.835 - 1.015 * wordsPerSentence - 84.6 * syllablesPerWord;
}

/** A partir de quantas palavras uma frase é considerada longa. */
export const LONG_SENTENCE = 25;
/** Palavras com esta quantidade de sílabas ou mais são polissílabas. */
export const LONG_WORD_SYLLABLES = 4;

export interface SentenceInfo {
  text: string;
  words: number;
}

export interface Readability {
  words: number;
  sentences: number;
  syllables: number;
  wordsPerSentence: number;
  syllablesPerWord: number;
  polysyllabicShare: number;
  score: number;
  band: Band;
  paragraphs: SentenceInfo[][];
  longSentences: SentenceInfo[];
  longWords: string[];
}

export function analyze(text: string): Readability | null {
  const list = words(text).filter((w) => /\p{L}/u.test(w));
  if (list.length === 0) return null;
  const syllableCounts = list.map(countSyllables);
  const syllables = syllableCounts.reduce((a, b) => a + b, 0);
  const paras = paragraphs(text).map((p) =>
    sentences(p).map((s) => ({
      text: s,
      words: words(s).filter((w) => /\p{L}/u.test(w)).length,
    })),
  );
  const sentenceCount = Math.max(
    1,
    paras.reduce((sum, p) => sum + p.length, 0),
  );
  const wordsPerSentence = list.length / sentenceCount;
  const syllablesPerWord = syllables / list.length;
  const score = fleschPt(wordsPerSentence, syllablesPerWord);
  const longWordSet = new Set<string>();
  list.forEach((w, i) => {
    if (syllableCounts[i] >= LONG_WORD_SYLLABLES)
      longWordSet.add(w.toLocaleLowerCase('pt-BR'));
  });
  return {
    words: list.length,
    sentences: sentenceCount,
    syllables,
    wordsPerSentence,
    syllablesPerWord,
    polysyllabicShare:
      syllableCounts.filter((n) => n >= LONG_WORD_SYLLABLES).length /
      list.length,
    score,
    band: bandFor(score),
    paragraphs: paras,
    longSentences: paras.flat().filter((s) => s.words > LONG_SENTENCE),
    longWords: [...longWordSet],
  };
}
