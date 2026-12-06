/** Gerador de Lorem Ipsum com aleatoriedade injetável (para testes). */

export const WORDS =
  `lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum curabitur pretium tincidunt lacus nulla gravida orci a odio nullam varius turpis et commodo pharetra eros bibendum elit nec luctus magna felis sollicitudin mauris integer dignissim nunc quam vitae semper ligula porttitor fermentum vestibulum ante primis faucibus ultrices posuere cubilia curae aliquam erat volutpat donec placerat nisl sapien`.split(
    ' ',
  );

export const CLASSIC_START =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit';

export type Unit = 'paragrafos' | 'frases' | 'palavras';

export interface LoremOptions {
  unit: Unit;
  count: number;
  startWithLorem?: boolean;
  rng?: () => number;
}

const between = (rng: () => number, min: number, max: number) =>
  min + Math.floor(rng() * (max - min + 1));
const pick = (rng: () => number) => WORDS[Math.floor(rng() * WORDS.length)];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function sentence(rng: () => number): string {
  const n = between(rng, 6, 14);
  const words = Array.from({ length: n }, () => pick(rng));
  // Vírgula ocasional no meio de frases mais longas.
  if (n > 8 && rng() < 0.6) {
    const at = between(rng, 3, n - 4);
    words[at] = `${words[at]},`;
  }
  return `${cap(words.join(' '))}.`;
}

/** Gera uma lista de parágrafos (cada item é um parágrafo; em "frases" e "palavras" vem um só). */
export function generate({
  unit,
  count,
  startWithLorem = true,
  rng = Math.random,
}: LoremOptions): string[] {
  const n = Math.max(0, Math.floor(count));
  if (n === 0) return [];
  if (unit === 'palavras') {
    const base = startWithLorem
      ? CLASSIC_START.replace(',', '').toLowerCase().split(' ')
      : [];
    const words = [...base.slice(0, n)];
    while (words.length < n) words.push(pick(rng));
    return [`${cap(words.join(' '))}.`];
  }
  const sentences = (k: number) =>
    Array.from({ length: k }, () => sentence(rng));
  if (unit === 'frases') {
    const list = sentences(n);
    if (startWithLorem) list[0] = `${CLASSIC_START}.`;
    return [list.join(' ')];
  }
  const paras = Array.from({ length: n }, () => sentences(between(rng, 4, 7)));
  if (startWithLorem) paras[0][0] = `${CLASSIC_START}.`;
  return paras.map((p) => p.join(' '));
}

export const asText = (paragraphs: string[]) => paragraphs.join('\n\n');
export const asHtml = (paragraphs: string[]) =>
  paragraphs.map((p) => `<p>${p}</p>`).join('\n');
