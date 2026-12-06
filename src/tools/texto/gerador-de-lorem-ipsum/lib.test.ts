import { describe, expect, it } from 'vitest';
import { asHtml, generate } from './lib';

const seeded = (seed = 42) => {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 2 ** 32;
    return s / 2 ** 32;
  };
};

describe('lorem ipsum', () => {
  it('gera parágrafos começando com Lorem ipsum', () => {
    const out = generate({ unit: 'paragrafos', count: 3, rng: seeded() });
    expect(out).toHaveLength(3);
    expect(
      out[0].startsWith(
        'Lorem ipsum dolor sit amet, consectetur adipiscing elit.',
      ),
    ).toBe(true);
  });

  it('gera o número exato de palavras', () => {
    const [text] = generate({ unit: 'palavras', count: 3, rng: seeded() });
    expect(text).toBe('Lorem ipsum dolor.');
    const [long] = generate({ unit: 'palavras', count: 50, rng: seeded() });
    expect(long.split(' ')).toHaveLength(50);
  });

  it('gera frases', () => {
    const [text] = generate({
      unit: 'frases',
      count: 4,
      startWithLorem: false,
      rng: seeded(),
    });
    expect(text.match(/\./g)).toHaveLength(4);
    expect(text.startsWith('Lorem ipsum dolor sit amet')).toBe(false);
  });

  it('zero gera vazio e HTML embrulha em <p>', () => {
    expect(generate({ unit: 'frases', count: 0 })).toEqual([]);
    expect(asHtml(['a', 'b'])).toBe('<p>a</p>\n<p>b</p>');
  });
});
