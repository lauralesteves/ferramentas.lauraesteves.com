/** Geração de senhas com crypto.getRandomValues, sem viés de módulo. */

export type RandomSource = (array: Uint32Array<ArrayBuffer>) => unknown;

const defaultSource: RandomSource = (array) => crypto.getRandomValues(array);

/** Inteiro uniforme em [0, max) por amostragem com rejeição. */
export function randomInt(max: number, source: RandomSource = defaultSource) {
  if (!Number.isInteger(max) || max <= 0 || max > 2 ** 32)
    throw new RangeError('max inválido');
  const limit = 2 ** 32 - (2 ** 32 % max);
  const buf = new Uint32Array(1);
  for (;;) {
    source(buf);
    if (buf[0] < limit) return buf[0] % max;
  }
}

export const SETS = {
  lower: 'abcdefghijklmnopqrstuvwxyz',
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  digits: '0123456789',
  symbols: '!@#$%&*()-_=+[]{};:,.<>/?~^',
} as const;

export type SetName = keyof typeof SETS;

export const AMBIGUOUS = 'Il1|O0o`\'"';

export interface PasswordOptions {
  length: number;
  sets: Record<SetName, boolean>;
  excludeAmbiguous: boolean;
  /** Caracteres extras a remover do conjunto. */
  exclude?: string;
}

/** Conjuntos ativos já filtrados (sem repetidos e sem os excluídos). */
export function activeSets(options: PasswordOptions): string[] {
  const banned = new Set(
    (options.excludeAmbiguous ? AMBIGUOUS : '') + (options.exclude ?? ''),
  );
  const seen = new Set<string>();
  const out: string[] = [];
  for (const name of Object.keys(SETS) as SetName[]) {
    if (!options.sets[name]) continue;
    const chars = [...SETS[name]]
      .filter((c) => !banned.has(c) && !seen.has(c))
      .join('');
    for (const c of chars) seen.add(c);
    if (chars) out.push(chars);
  }
  return out;
}

export function poolSize(options: PasswordOptions): number {
  return activeSets(options).reduce((n, s) => n + s.length, 0);
}

/**
 * Gera uma senha com pelo menos um caractere de cada conjunto marcado
 * (quando o tamanho permite) e embaralha com Fisher-Yates.
 */
export function generatePassword(
  options: PasswordOptions,
  source: RandomSource = defaultSource,
): string {
  const sets = activeSets(options);
  if (sets.length === 0 || options.length < 1) return '';
  const pool = sets.join('');
  const chars: string[] = [];
  if (options.length >= sets.length) {
    for (const set of sets) chars.push(set[randomInt(set.length, source)]);
  }
  while (chars.length < options.length)
    chars.push(pool[randomInt(pool.length, source)]);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1, source);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

/** Entropia em bits de uma senha aleatória de `length` caracteres de um conjunto. */
export const entropyBits = (length: number, pool: number): number =>
  pool > 1 && length > 0 ? length * Math.log2(pool) : 0;

export interface Strength {
  label: string;
  /** 0 a 4, para a barra. */
  level: number;
  tone: 'danger' | 'amber' | 'green' | 'cyan';
}

export function strength(bits: number): Strength {
  if (bits < 28) return { label: 'Muito fraca', level: 0, tone: 'danger' };
  if (bits < 36) return { label: 'Fraca', level: 1, tone: 'danger' };
  if (bits < 60) return { label: 'Razoável', level: 2, tone: 'amber' };
  if (bits < 100) return { label: 'Forte', level: 3, tone: 'green' };
  return { label: 'Muito forte', level: 4, tone: 'cyan' };
}

/**
 * Tempo médio para achar a senha por força bruta (metade do espaço),
 * a `guessesPerSecond` tentativas por segundo, em texto pt-BR.
 */
export function crackTime(bits: number, guessesPerSecond = 1e10): string {
  if (bits <= 0) return 'instantâneo';
  const seconds = 2 ** (bits - 1) / guessesPerSecond;
  if (seconds < 1) return 'menos de 1 segundo';
  const units: [number, string, string][] = [
    [60, 'segundo', 'segundos'],
    [60, 'minuto', 'minutos'],
    [24, 'hora', 'horas'],
    [365.25, 'dia', 'dias'],
    [100, 'ano', 'anos'],
    [10, 'século', 'séculos'],
    [1000, 'milênio', 'milênios'],
  ];
  let value = seconds;
  for (const [size, one, many] of units) {
    if (value < size || one === 'milênio') {
      if (one === 'milênio' && value >= 1e6) return 'mais de 1 bilhão de anos';
      const n = Math.floor(value);
      return `${n.toLocaleString('pt-BR')} ${n === 1 ? one : many}`;
    }
    value /= size;
  }
  return 'mais de 1 bilhão de anos';
}
