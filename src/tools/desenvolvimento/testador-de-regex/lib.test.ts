import { describe, expect, it } from 'vitest';
import { replaceAll, runRegex, segments, translateRegexError } from './lib';

describe('runRegex', () => {
  it('lista casamentos com grupos numerados e nomeados', () => {
    const r = runRegex('(?<dia>\\d{2})/(\\d{2})', 'g', 'Datas: 05/12 e 25/12.');
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.matches).toHaveLength(2);
    expect(r.matches[0]).toMatchObject({
      index: 7,
      end: 12,
      text: '05/12',
      groups: ['05', '12'],
      named: { dia: '05' },
    });
  });

  it('sem g devolve só o primeiro', () => {
    const r = runRegex('a', '', 'aaa');
    expect(r.ok && r.matches.length).toBe(1);
  });

  it('não trava em casamentos vazios', () => {
    const r = runRegex('x*', 'g', 'abc');
    expect(r.ok && r.matches.length).toBe(4);
    const u = runRegex('', 'gu', '😀a');
    expect(u.ok && u.matches.map((m) => m.index)).toEqual([0, 2, 3]);
  });

  it('respeita o limite de casamentos', () => {
    const r = runRegex('.', 'g', 'abcdef', 3);
    expect(r.ok && r.truncated).toBe(true);
    expect(r.ok && r.matches.length).toBe(3);
  });

  it('traduz erros de sintaxe', () => {
    const r = runRegex('(abc', '', 'x');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/Parêntese/);
    expect(
      translateRegexError('Invalid regular expression: /+/: Nothing to repeat'),
    ).toMatch(/Quantificador/);
  });
});

describe('segments e replaceAll', () => {
  it('divide o texto em pedaços', () => {
    const r = runRegex('b+', 'g', 'abbcb');
    if (!r.ok) throw new Error();
    expect(segments('abbcb', r.matches)).toEqual([
      { text: 'a', match: -1 },
      { text: 'bb', match: 0 },
      { text: 'c', match: -1 },
      { text: 'b', match: 1 },
    ]);
  });

  it('substitui com referências', () => {
    expect(replaceAll('(\\w+)@(\\w+)', 'g', 'ana@x bia@y', '$2:$1')).toBe(
      'x:ana y:bia',
    );
    expect(replaceAll('(', 'g', 'a', 'b')).toBeNull();
  });
});
