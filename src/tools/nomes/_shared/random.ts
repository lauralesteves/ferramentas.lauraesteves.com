/** Utilidades de sorteio para os geradores de nomes. */

export type Rng = () => number;

/** Gerador determinístico (mulberry32), útil nos testes. */
export function seeded(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick<T>(list: readonly T[], rng: Rng = Math.random): T {
  return list[Math.floor(rng() * list.length)];
}

export function chance(probability: number, rng: Rng = Math.random): boolean {
  return rng() < probability;
}

export const capitalize = (word: string) =>
  word.charAt(0).toLocaleUpperCase('pt-BR') + word.slice(1);

/** "o grande lobo" → "O Grande Lobo", mantendo preposições curtas em minúsculo. */
export function titleCase(text: string): string {
  const small = new Set([
    'de',
    'da',
    'do',
    'das',
    'dos',
    'e',
    'em',
    'na',
    'no',
    'nas',
    'nos',
    'com',
    'a',
    'o',
    'as',
    'os',
    'of',
    'the',
    'and',
    'in',
    'on',
    'for',
  ]);
  return text
    .split(' ')
    .map((word, index) =>
      index > 0 && small.has(word.toLowerCase())
        ? word.toLowerCase()
        : capitalize(word),
    )
    .join(' ');
}

/**
 * Chama `make` até juntar `count` resultados diferentes (ou desistir depois de
 * várias tentativas, se a combinação for pequena).
 */
export function unique(
  count: number,
  make: () => string,
  maxAttempts = count * 40,
): string[] {
  const seen = new Set<string>();
  for (let i = 0; i < maxAttempts && seen.size < count; i += 1) {
    const name = make().replace(/\s+/g, ' ').trim();
    if (name) seen.add(name);
  }
  return [...seen];
}
