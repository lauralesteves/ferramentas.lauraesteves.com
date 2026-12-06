/** Inteiro uniforme em [0, max) usando crypto.getRandomValues (sem viés de módulo). */
export function secureRandomInt(max: number): number {
  if (!Number.isInteger(max) || max <= 0 || max > 2 ** 32) {
    throw new RangeError('max inválido');
  }
  const limit = 2 ** 32 - (2 ** 32 % max);
  const buffer = new Uint32Array(1);
  for (;;) {
    crypto.getRandomValues(buffer);
    if (buffer[0] < limit) return buffer[0] % max;
  }
}

/** Função que devolve inteiro em [0, max). Injetável nos testes. */
export type RandomInt = (max: number) => number;
