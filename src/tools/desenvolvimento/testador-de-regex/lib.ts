/** Execução de regex JavaScript com grupos, limites e segmentos para destaque. */

export interface RegexMatch {
  index: number;
  end: number;
  text: string;
  groups: (string | undefined)[];
  named: Record<string, string | undefined>;
}

export type RegexRun =
  | { ok: true; matches: RegexMatch[]; truncated: boolean; regex: RegExp }
  | { ok: false; error: string };

export const MAX_MATCHES = 1000;

const ERRORS: [RegExp, string][] = [
  [
    /unterminated group|missing \)|unmatched '\('/i,
    'Parêntese "(" sem fechamento.',
  ],
  [/unmatched '\)'|unmatched \)/i, 'Parêntese ")" sem abertura.'],
  [/unterminated character class|missing \]/i, 'Colchete "[" sem fechamento.'],
  [
    /nothing to repeat/i,
    'Quantificador (*, +, ? ou {}) sem nada antes para repetir.',
  ],
  [
    /invalid flags|invalid regular expression flags/i,
    'Flag inválida ou repetida.',
  ],
  [/\\ at end of pattern|trailing \\/i, 'Barra invertida "\\" sozinha no fim.'],
  [/invalid group/i, 'Grupo inválido (confira a sintaxe de (?…)).'],
  [/duplicate capture group name/i, 'Nome de grupo repetido.'],
  [/range out of order/i, 'Intervalo fora de ordem dentro de [ ].'],
  [
    /invalid escape|invalid unicode escape/i,
    'Escape inválido (com a flag u, escapes desconhecidos são proibidos).',
  ],
];

export function translateRegexError(message: string): string {
  for (const [re, text] of ERRORS) if (re.test(message)) return text;
  return message.replace(/^Invalid regular expression:\s*/i, '');
}

export function runRegex(
  pattern: string,
  flags: string,
  text: string,
  limit = MAX_MATCHES,
): RegexRun {
  let regex: RegExp;
  try {
    regex = new RegExp(pattern, flags);
  } catch (error) {
    return { ok: false, error: translateRegexError((error as Error).message) };
  }
  const matches: RegexMatch[] = [];
  let truncated = false;
  const toMatch = (m: RegExpExecArray): RegexMatch => ({
    index: m.index,
    end: m.index + m[0].length,
    text: m[0],
    groups: m.slice(1),
    named: m.groups ? { ...m.groups } : {},
  });
  if (flags.includes('g') || flags.includes('y')) {
    const global = flags.includes('g')
      ? regex
      : new RegExp(pattern, `${flags}g`);
    global.lastIndex = 0;
    for (;;) {
      const m = global.exec(text);
      if (!m) break;
      if (matches.length >= limit) {
        truncated = true;
        break;
      }
      matches.push(toMatch(m));
      if (m[0] === '') {
        // Evita laço infinito em casamentos vazios.
        const unicode = flags.includes('u') || flags.includes('v');
        const code = text.codePointAt(global.lastIndex);
        global.lastIndex +=
          unicode && code !== undefined && code > 0xffff ? 2 : 1;
        if (global.lastIndex > text.length) break;
      }
      if (flags.includes('y') && !flags.includes('g')) break;
    }
  } else {
    const m = regex.exec(text);
    if (m) matches.push(toMatch(m));
  }
  return { ok: true, matches, truncated, regex };
}

export interface Segment {
  text: string;
  /** Índice do casamento, ou -1 para texto comum. */
  match: number;
}

/** Corta o texto em pedaços comuns e casados, para desenhar o destaque. */
export function segments(text: string, matches: RegexMatch[]): Segment[] {
  const out: Segment[] = [];
  let pos = 0;
  matches.forEach((m, i) => {
    if (m.end === m.index) return;
    if (m.index > pos) out.push({ text: text.slice(pos, m.index), match: -1 });
    out.push({ text: text.slice(m.index, m.end), match: i });
    pos = m.end;
  });
  if (pos < text.length) out.push({ text: text.slice(pos), match: -1 });
  return out;
}

/** Aplica a substituição (com $1, $<nome>, $& etc.). */
export function replaceAll(
  pattern: string,
  flags: string,
  text: string,
  replacement: string,
): string | null {
  try {
    return text.replace(new RegExp(pattern, flags), replacement);
  } catch {
    return null;
  }
}
