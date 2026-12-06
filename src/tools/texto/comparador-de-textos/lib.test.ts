import { describe, expect, it } from 'vitest';
import {
  compareTexts,
  diff,
  sideBySide,
  stats,
  toUnified,
  wordDiff,
} from './lib';

const apply = (edits: { op: string; value: string }[]) =>
  edits.filter((e) => e.op !== 'delete').map((e) => e.value);
const original = (edits: { op: string; value: string }[]) =>
  edits.filter((e) => e.op !== 'insert').map((e) => e.value);

describe('diff', () => {
  it('reconstrói os dois lados', () => {
    const cases: [string[], string[]][] = [
      [[], []],
      [['a'], []],
      [[], ['b']],
      ['abcabba'.split(''), 'cbabac'.split('')],
      ['abcdef'.split(''), 'abxdyf'.split('')],
      ['xyz'.split(''), 'xyz'.split('')],
    ];
    for (const [a, b] of cases) {
      const edits = diff(a, b);
      expect(apply(edits)).toEqual(b);
      expect(original(edits)).toEqual(a);
    }
  });

  it('é mínimo no exemplo clássico', () => {
    const edits = diff('abcabba'.split(''), 'cbabac'.split(''));
    expect(edits.filter((e) => e.op !== 'equal')).toHaveLength(5);
  });

  it('aguenta textos aleatórios', () => {
    for (let t = 0; t < 50; t += 1) {
      const rand = () =>
        Array.from(
          { length: Math.floor(Math.random() * 20) },
          () => 'abc'[Math.floor(Math.random() * 3)],
        );
      const a = rand();
      const b = rand();
      const edits = diff(a, b);
      expect(apply(edits)).toEqual(b);
      expect(original(edits)).toEqual(a);
    }
  });
});

describe('compareTexts', () => {
  it('numera linhas e conta mudanças', () => {
    const rows = compareTexts('um\ndois\ntrês', 'um\nDOIS\ntrês\nquatro');
    expect(stats(rows)).toEqual({ added: 2, removed: 1, unchanged: 2 });
    expect(rows[1]).toMatchObject({ type: 'delete', left: 2, text: 'dois' });
    expect(rows[2]).toMatchObject({ type: 'insert', right: 2, text: 'DOIS' });
    expect(rows[4]).toMatchObject({ type: 'insert', right: 4, text: 'quatro' });
    expect(toUnified(rows)).toBe(' um\n-dois\n+DOIS\n três\n+quatro');
  });

  it('ignora caixa e espaços quando pedido', () => {
    expect(
      stats(
        compareTexts('Olá  mundo', 'olá mundo ', {
          ignoreCase: true,
          ignoreWhitespace: true,
        }),
      ),
    ).toEqual({
      added: 0,
      removed: 0,
      unchanged: 1,
    });
  });

  it('destaca palavras alteradas', () => {
    const { left, right } = wordDiff(
      'o gato preto dorme',
      'o gato branco dorme',
    );
    expect(left.filter((s) => s.changed).map((s) => s.text)).toEqual(['preto']);
    expect(right.filter((s) => s.changed).map((s) => s.text)).toEqual([
      'branco',
    ]);
  });
});

describe('sideBySide', () => {
  it('alinha remoções e inserções', () => {
    const pairs = sideBySide(compareTexts('a\nb\nc', 'a\nB\nc\nd'));
    expect(pairs).toHaveLength(4);
    expect(pairs[1][0]?.text).toBe('b');
    expect(pairs[1][1]?.text).toBe('B');
    expect(pairs[3][0]).toBeNull();
  });
});
