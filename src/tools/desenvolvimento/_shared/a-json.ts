/**
 * Validação de JSON com mensagens em português e posição exata do erro.
 * O `JSON.parse` nativo dá mensagens diferentes em cada navegador, então
 * aqui há um analisador estrito próprio que só serve para localizar o erro
 * e coletar avisos (chaves repetidas). O valor em si vem do `JSON.parse`.
 */

export interface JsonPosition {
  offset: number;
  line: number;
  column: number;
}

export interface JsonIssue extends JsonPosition {
  message: string;
}

export interface JsonStats {
  rootType: string;
  depth: number;
  objects: number;
  arrays: number;
  keys: number;
  values: number;
}

export type JsonResult =
  | { ok: true; value: unknown; warnings: JsonIssue[]; stats: JsonStats }
  | { ok: false; error: JsonIssue };

/** Linha e coluna (contadas a partir de 1) de um deslocamento no texto. */
export function positionAt(text: string, offset: number): JsonPosition {
  let line = 1;
  let lineStart = 0;
  const end = Math.min(offset, text.length);
  for (let i = 0; i < end; i++) {
    if (text.charCodeAt(i) === 10) {
      line += 1;
      lineStart = i + 1;
    }
  }
  return { offset, line, column: end - lineStart + 1 };
}

class JsonSyntaxError extends Error {
  constructor(
    message: string,
    readonly offset: number,
  ) {
    super(message);
  }
}

const describeChar = (ch: string | undefined): string => {
  if (ch === undefined) return 'fim do texto';
  if (ch === '\n') return 'quebra de linha';
  if (ch === '\t') return 'tabulação';
  return `"${ch}"`;
};

const NUMBER = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;

function analyze(text: string) {
  let i = 0;
  const warnings: { message: string; offset: number }[] = [];
  const stats: JsonStats = {
    rootType: '',
    depth: 0,
    objects: 0,
    arrays: 0,
    keys: 0,
    values: 0,
  };

  function fail(message: string, at = i): never {
    throw new JsonSyntaxError(message, at);
  }

  const skip = () => {
    for (;;) {
      const c = text[i];
      if (c === ' ' || c === '\t' || c === '\n' || c === '\r') {
        i += 1;
      } else if (c === '/' && (text[i + 1] === '/' || text[i + 1] === '*')) {
        fail('Comentários não são permitidos em JSON.');
      } else {
        return;
      }
    }
  };

  function unexpected(expected: string): never {
    const c = text[i];
    if (c === undefined) fail(`Fim inesperado do texto: esperava ${expected}.`);
    if (c === "'") fail('Use aspas duplas ("), não aspas simples.');
    return fail(
      `Caractere inesperado ${describeChar(c)}: esperava ${expected}.`,
    );
  }

  const parseString = (): string => {
    const start = i;
    i += 1; // aspas de abertura
    let out = '';
    for (;;) {
      const c = text[i];
      if (c === undefined) fail('String sem aspas de fechamento.', start);
      if (c === '"') {
        i += 1;
        return out;
      }
      if (c === '\n') fail('Quebra de linha dentro de string: use \\n.');
      if (c.charCodeAt(0) < 0x20)
        fail('Caractere de controle dentro de string: escape com \\.');
      if (c === '\\') {
        const e = text[i + 1];
        if (e === 'u') {
          const hex = text.slice(i + 2, i + 6);
          if (!/^[0-9a-fA-F]{4}$/.test(hex))
            fail('Escape \\u precisa de 4 dígitos hexadecimais.');
          out += String.fromCharCode(Number.parseInt(hex, 16));
          i += 6;
          continue;
        }
        if (e === undefined || !'"\\/bfnrt'.includes(e))
          fail(`Escape inválido \\${e ?? ''} dentro de string.`);
        out += e;
        i += 2;
        continue;
      }
      out += c;
      i += 1;
    }
  };

  const parseValue = (depth: number): void => {
    skip();
    stats.depth = Math.max(stats.depth, depth);
    stats.values += 1;
    const c = text[i];
    if (c === '{') {
      parseObject(depth);
      return;
    }
    if (c === '[') {
      parseArray(depth);
      return;
    }
    if (c === '"') {
      parseString();
      return;
    }
    if (c === '-' || (c !== undefined && c >= '0' && c <= '9')) {
      NUMBER.lastIndex = i;
      const m = NUMBER.exec(text);
      if (!m) fail('Número inválido.');
      i += m[0].length;
      const next = text[i];
      if (next !== undefined && /[0-9.eE]/.test(next))
        fail('Número inválido (zeros à esquerda ou ponto sem dígitos).');
      return;
    }
    for (const word of ['true', 'false', 'null']) {
      if (text.startsWith(word, i)) {
        i += word.length;
        return;
      }
    }
    if (c !== undefined && /[A-Za-z_]/.test(c)) {
      const word = /[A-Za-z_$][\w$]*/y;
      word.lastIndex = i;
      const m = word.exec(text);
      const name = m ? m[0] : c;
      if (name === 'undefined' || name === 'NaN' || name === 'Infinity')
        fail(`${name} não existe em JSON. Use null ou um número.`);
      fail(`Valor inesperado "${name}". Strings precisam de aspas duplas.`);
    }
    unexpected('um valor (objeto, lista, string, número, true, false ou null)');
  };

  const parseObject = (depth: number) => {
    stats.objects += 1;
    i += 1;
    skip();
    if (text[i] === '}') {
      i += 1;
      return;
    }
    const seen = new Set<string>();
    for (;;) {
      skip();
      if (text[i] === '}') fail('Vírgula sobrando antes de "}".', i);
      if (text[i] !== '"') {
        if (text[i] !== undefined && /[A-Za-z_$]/.test(text[i]))
          fail('Nome de propriedade precisa estar entre aspas duplas.');
        unexpected('o nome da propriedade entre aspas duplas');
      }
      const keyStart = i;
      const key = parseString();
      stats.keys += 1;
      if (seen.has(key))
        warnings.push({
          message: `Chave repetida "${key}": só o último valor vale.`,
          offset: keyStart,
        });
      seen.add(key);
      skip();
      if (text[i] !== ':') unexpected('":" depois do nome da propriedade');
      i += 1;
      parseValue(depth + 1);
      skip();
      if (text[i] === ',') {
        i += 1;
        continue;
      }
      if (text[i] === '}') {
        i += 1;
        return;
      }
      unexpected('"," ou "}" depois do valor');
    }
  };

  const parseArray = (depth: number) => {
    stats.arrays += 1;
    i += 1;
    skip();
    if (text[i] === ']') {
      i += 1;
      return;
    }
    for (;;) {
      skip();
      if (text[i] === ']') fail('Vírgula sobrando antes de "]".', i);
      parseValue(depth + 1);
      skip();
      if (text[i] === ',') {
        i += 1;
        continue;
      }
      if (text[i] === ']') {
        i += 1;
        return;
      }
      unexpected('"," ou "]" depois do item');
    }
  };

  skip();
  if (i >= text.length) fail('O texto está vazio.', 0);
  const first = text[i];
  parseValue(1);
  skip();
  if (i < text.length) fail('Conteúdo extra depois do fim do JSON.');
  stats.rootType =
    first === '{'
      ? 'objeto'
      : first === '['
        ? 'lista'
        : first === '"'
          ? 'string'
          : first === 't' || first === 'f'
            ? 'booleano'
            : first === 'n'
              ? 'null'
              : 'número';
  return { warnings, stats };
}

/** Valida e interpreta um JSON. Em caso de erro, diz onde e por quê. */
export function parseJson(text: string): JsonResult {
  // BOM no início é comum em arquivos salvos no Windows.
  const source = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  try {
    const { warnings, stats } = analyze(source);
    const value = JSON.parse(source);
    return {
      ok: true,
      value,
      stats,
      warnings: warnings.map((w) => ({
        ...positionAt(source, w.offset),
        message: w.message,
      })),
    };
  } catch (error) {
    if (error instanceof JsonSyntaxError) {
      return {
        ok: false,
        error: { ...positionAt(source, error.offset), message: error.message },
      };
    }
    return {
      ok: false,
      error: {
        ...positionAt(source, 0),
        message: error instanceof Error ? error.message : String(error),
      },
    };
  }
}

/** Trecho do texto em volta da linha do erro, com um ^ apontando a coluna. */
export function codeFrame(text: string, line: number, column: number): string {
  const lines = text.split('\n');
  const from = Math.max(1, line - 2);
  const to = Math.min(lines.length, line + 1);
  const width = String(to).length;
  const out: string[] = [];
  for (let n = from; n <= to; n++) {
    const marker = n === line ? '>' : ' ';
    out.push(`${marker} ${String(n).padStart(width)} | ${lines[n - 1] ?? ''}`);
    if (n === line) {
      const prefix = (lines[n - 1] ?? '')
        .slice(0, column - 1)
        .replace(/[^\t]/g, ' ');
      out.push(`  ${' '.repeat(width)} | ${prefix}^`);
    }
  }
  return out.join('\n');
}

export type JsonIndent = '2' | '4' | 'tab' | 'min';

const sortDeep = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(sortDeep);
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value).sort((a, b) => a.localeCompare(b)))
      out[key] = sortDeep((value as Record<string, unknown>)[key]);
    return out;
  }
  return value;
};

/** Serializa com a indentação escolhida e, se pedido, chaves em ordem alfabética. */
export function stringifyJson(
  value: unknown,
  indent: JsonIndent,
  sortKeys = false,
): string {
  const data = sortKeys ? sortDeep(value) : value;
  const space =
    indent === 'min' ? undefined : indent === 'tab' ? '\t' : Number(indent);
  return JSON.stringify(data, null, space);
}
