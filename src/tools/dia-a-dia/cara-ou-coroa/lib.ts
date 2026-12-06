import type { RandomInt } from '../_shared/a-random';

export type Side = 'cara' | 'coroa';

export const MAX_COINS = 100;

export const flip = (count: number, random: RandomInt): Side[] =>
  Array.from({ length: count }, () => (random(2) === 0 ? 'cara' : 'coroa'));

export interface Streak {
  side: Side | null;
  length: number;
}

export interface Stats {
  total: number;
  cara: number;
  coroa: number;
  longest: Streak;
  current: Streak;
}

/** Placar e sequências de uma lista de lançamentos em ordem cronológica. */
export function stats(sequence: Side[]): Stats {
  let cara = 0;
  let longest: Streak = { side: null, length: 0 };
  let current: Streak = { side: null, length: 0 };
  for (const side of sequence) {
    if (side === 'cara') cara += 1;
    current =
      current.side === side
        ? { side, length: current.length + 1 }
        : { side, length: 1 };
    if (current.length > longest.length) longest = current;
  }
  return {
    total: sequence.length,
    cara,
    coroa: sequence.length - cara,
    longest,
    current,
  };
}
