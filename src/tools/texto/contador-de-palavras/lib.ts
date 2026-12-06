import {
  graphemeCount,
  minutesFor,
  paragraphs,
  STOPWORDS_PT,
  sentences,
  words,
} from '../_shared/text';

/** Velocidades médias em português (palavras por minuto). */
export const READING_WPM = 200;
export const SPEAKING_WPM = 130;

export interface WordStats {
  words: number;
  uniqueWords: number;
  characters: number;
  charactersNoSpaces: number;
  sentences: number;
  paragraphs: number;
  lines: number;
  avgWordLength: number;
  avgWordsPerSentence: number;
  longestWord: string;
  readingMinutes: number;
  speakingMinutes: number;
}

export function analyze(text: string): WordStats {
  const list = words(text);
  const sentenceCount = sentences(text).length;
  const letters = list.reduce((sum, w) => sum + graphemeCount(w), 0);
  const unique = new Set(list.map((w) => w.toLocaleLowerCase('pt-BR')));
  const longestWord = list.reduce(
    (longest, w) => (graphemeCount(w) > graphemeCount(longest) ? w : longest),
    '',
  );
  return {
    words: list.length,
    uniqueWords: unique.size,
    characters: graphemeCount(text),
    charactersNoSpaces: graphemeCount(text.replace(/\s/g, '')),
    sentences: sentenceCount,
    paragraphs: paragraphs(text).length,
    lines: text === '' ? 0 : text.split(/\r?\n/).length,
    avgWordLength: list.length ? letters / list.length : 0,
    avgWordsPerSentence: sentenceCount ? list.length / sentenceCount : 0,
    longestWord,
    readingMinutes: minutesFor(list.length, READING_WPM),
    speakingMinutes: minutesFor(list.length, SPEAKING_WPM),
  };
}

export interface Frequency {
  word: string;
  count: number;
  share: number;
}

/** Palavras mais frequentes (sem diferenciar maiúsculas). */
export function topWords(
  text: string,
  { limit = 10, ignoreStopwords = true, minLength = 1 } = {},
): Frequency[] {
  const list = words(text).map((w) => w.toLocaleLowerCase('pt-BR'));
  const counts = new Map<string, number>();
  for (const w of list) {
    if (ignoreStopwords && STOPWORDS_PT.has(w)) continue;
    if (graphemeCount(w) < minLength) continue;
    if (/^\p{N}+([.,]\p{N}+)*$/u.test(w)) continue;
    counts.set(w, (counts.get(w) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR'))
    .slice(0, limit)
    .map(([word, count]) => ({
      word,
      count,
      share: list.length ? count / list.length : 0,
    }));
}
