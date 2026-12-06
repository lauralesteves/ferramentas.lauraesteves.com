import type { RandomInt } from '../_shared/a-random';

/** Notação de dados: "2d6+3", "d20", "4d6kh3", "1d8+1d4-1", "d%". */

export const MAX_DICE = 100;
export const MAX_SIDES = 1000;

export interface DiceTerm {
  kind: 'dice';
  sign: 1 | -1;
  count: number;
  sides: number;
  /** Manter os N maiores (kh) ou menores (kl). */
  keep?: { mode: 'h' | 'l'; n: number };
}

export interface ConstTerm {
  kind: 'const';
  sign: 1 | -1;
  value: number;
}

export type Term = DiceTerm | ConstTerm;

export type ParseResult =
  | { ok: true; terms: Term[] }
  | { ok: false; error: string };

const TERM = /^(\d*)d(\d+|%)(?:k([hl]?)(\d+))?$|^(\d+)$/;

export function parseNotation(input: string): ParseResult {
  const text = input.toLowerCase().replace(/[−–]/g, '-').replace(/\s+/g, '');
  if (text === '')
    return { ok: false, error: 'Digite uma rolagem, ex.: 2d6+3.' };
  const parts = text.match(/[+-]?[^+-]+/g);
  if (!parts || parts.join('') !== text)
    return { ok: false, error: 'Notação inválida.' };

  const terms: Term[] = [];
  let dice = 0;
  for (const part of parts) {
    const sign: 1 | -1 = part.startsWith('-') ? -1 : 1;
    const body = part.replace(/^[+-]/, '');
    const m = TERM.exec(body);
    if (!m) return { ok: false, error: `Não entendi "${body}".` };
    if (m[5] !== undefined) {
      terms.push({ kind: 'const', sign, value: Number(m[5]) });
      continue;
    }
    const count = m[1] === '' ? 1 : Number(m[1]);
    const sides = m[2] === '%' ? 100 : Number(m[2]);
    if (count < 1) return { ok: false, error: 'Role pelo menos 1 dado.' };
    if (sides < 2 || sides > MAX_SIDES)
      return { ok: false, error: `Use dados de 2 a ${MAX_SIDES} lados.` };
    dice += count;
    if (dice > MAX_DICE)
      return { ok: false, error: `No máximo ${MAX_DICE} dados por rolagem.` };
    const term: DiceTerm = { kind: 'dice', sign, count, sides };
    if (m[4] !== undefined) {
      const n = Number(m[4]);
      if (n < 1 || n > count)
        return { ok: false, error: `Mantenha de 1 a ${count} dados.` };
      term.keep = { mode: m[3] === 'l' ? 'l' : 'h', n };
    }
    terms.push(term);
  }
  return { ok: true, terms };
}

export interface RolledTerm {
  term: Term;
  rolls: number[];
  /** Índices dos dados descartados (kh/kl). */
  dropped: number[];
  subtotal: number;
}

export interface Roll {
  notation: string;
  terms: RolledTerm[];
  total: number;
}

export function roll(terms: Term[], random: RandomInt, notation = ''): Roll {
  const rolled = terms.map((term): RolledTerm => {
    if (term.kind === 'const')
      return { term, rolls: [], dropped: [], subtotal: term.sign * term.value };
    const rolls = Array.from(
      { length: term.count },
      () => random(term.sides) + 1,
    );
    let dropped: number[] = [];
    if (term.keep) {
      const order = rolls
        .map((value, index) => ({ value, index }))
        .sort((a, b) =>
          term.keep?.mode === 'h' ? b.value - a.value : a.value - b.value,
        );
      dropped = order.slice(term.keep.n).map((o) => o.index);
    }
    const kept = rolls.filter((_, i) => !dropped.includes(i));
    const sum = kept.reduce((a, b) => a + b, 0);
    return { term, rolls, dropped, subtotal: term.sign * sum };
  });
  return {
    notation,
    terms: rolled,
    total: rolled.reduce((a, t) => a + t.subtotal, 0),
  };
}

/** Faixa possível de resultados. */
export function range(terms: Term[]): { min: number; max: number } {
  let min = 0;
  let max = 0;
  for (const t of terms) {
    if (t.kind === 'const') {
      min += t.sign * t.value;
      max += t.sign * t.value;
      continue;
    }
    const n = t.keep ? t.keep.n : t.count;
    const lo = n;
    const hi = n * t.sides;
    if (t.sign === 1) {
      min += lo;
      max += hi;
    } else {
      min -= hi;
      max -= lo;
    }
  }
  return { min, max };
}

/** Texto normalizado da notação (ex.: "2d6 + 3"). */
export function formatTerms(terms: Term[]): string {
  return terms
    .map((t, i) => {
      const body =
        t.kind === 'const'
          ? String(t.value)
          : `${t.count}d${t.sides}${t.keep ? `k${t.keep.mode}${t.keep.n}` : ''}`;
      if (i === 0) return t.sign === -1 ? `−${body}` : body;
      return `${t.sign === -1 ? '−' : '+'} ${body}`;
    })
    .join(' ');
}
