import { describe, expect, it } from 'vitest';
import { analyze, topWords } from './lib';

describe('contador de palavras', () => {
  it('lida com texto vazio', () => {
    const s = analyze('');
    expect(s.words).toBe(0);
    expect(s.lines).toBe(0);
    expect(s.avgWordsPerSentence).toBe(0);
  });

  it('conta palavras, frases e parágrafos', () => {
    const text = 'O gato subiu no telhado. O gato desceu!\n\nFim do conto.';
    const s = analyze(text);
    expect(s.words).toBe(11);
    expect(s.uniqueWords).toBe(9);
    expect(s.sentences).toBe(3);
    expect(s.paragraphs).toBe(2);
    expect(s.lines).toBe(3);
    expect(s.longestWord).toBe('telhado');
    expect(s.characters).toBe(text.length);
    expect(s.charactersNoSpaces).toBe(text.replace(/\s/g, '').length);
  });

  it('calcula tempo de leitura a 200 ppm', () => {
    const s = analyze(Array(400).fill('palavra').join(' '));
    expect(s.readingMinutes).toBe(2);
  });

  it('ranqueia palavras ignorando stopwords', () => {
    const top = topWords('O gato e o rato. O gato fugiu.');
    expect(top[0]).toEqual({ word: 'gato', count: 2, share: 2 / 8 });
    expect(top.map((t) => t.word)).not.toContain('o');
    expect(topWords('O o o', { ignoreStopwords: false })[0].count).toBe(3);
  });
});
