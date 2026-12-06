import { JSONPath } from 'jsonpath-plus';

export interface JsonPathMatch {
  /** Caminho em notação de ponto: $.loja.livros[0].titulo */
  path: string;
  /** Caminho normalizado com colchetes, como devolvido pela biblioteca. */
  normalized: string;
  /** JSON Pointer (RFC 6901): /loja/livros/0/titulo */
  pointer: string;
  value: unknown;
}

export interface JsonPathResult {
  matches: JsonPathMatch[];
  jsonError?: string;
  pathError?: string;
}

/** Converte $['a']['b c'][0] em $.a['b c'][0]. */
export function toDotPath(normalized: string): string {
  return normalized.replace(/\['((?:[^'\\]|\\.)*)'\]/g, (_, key: string) =>
    /^[A-Za-z_$][\w$]*$/.test(key) ? `.${key}` : `['${key}']`,
  );
}

/** Checagem simples de colchetes, parênteses e aspas balanceados. */
export function checkBalance(path: string): string | null {
  const stack: string[] = [];
  let quote = '';
  for (const ch of path) {
    if (quote) {
      if (ch === quote) quote = '';
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '[' || ch === '(') stack.push(ch);
    else if (ch === ']' || ch === ')') {
      const open = stack.pop();
      if ((ch === ']' && open !== '[') || (ch === ')' && open !== '(')) {
        return `"${ch}" sem abertura correspondente.`;
      }
    }
  }
  if (quote) return 'Aspas sem fechar.';
  if (stack.length) return `"${stack[stack.length - 1]}" sem fechar.`;
  return null;
}

export function runJsonPath(jsonText: string, path: string): JsonPathResult {
  let json: unknown;
  try {
    json = JSON.parse(jsonText);
  } catch (error) {
    return { matches: [], jsonError: (error as Error).message };
  }
  const expr = path.trim();
  if (!expr) return { matches: [] };
  if (!expr.startsWith('$') && !expr.startsWith('@')) {
    return {
      matches: [],
      pathError: 'A expressão deve começar com $ (a raiz do documento).',
    };
  }
  const balance = checkBalance(expr);
  if (balance) return { matches: [], pathError: balance };
  try {
    const raw = JSONPath({
      path: expr,
      json: json as object,
      resultType: 'all',
      eval: 'safe',
      wrap: true,
    }) as { path: string; pointer: string; value: unknown }[];
    return {
      matches: (raw ?? []).map((r) => ({
        path: toDotPath(r.path),
        normalized: r.path,
        pointer: r.pointer,
        value: r.value,
      })),
    };
  } catch (error) {
    return {
      matches: [],
      pathError: (error as Error).message.replace(/^jsonPath:\s*/, ''),
    };
  }
}

export const EXAMPLES: { path: string; label: string }[] = [
  { path: '$.loja.livros[*].titulo', label: 'Títulos de todos os livros' },
  { path: '$..autor', label: 'Todos os autores, em qualquer nível' },
  { path: '$.loja.livros[0]', label: 'Primeiro livro' },
  { path: '$.loja.livros[-1:]', label: 'Último livro' },
  { path: '$.loja.livros[0,2]', label: 'Livros 1 e 3' },
  { path: '$.loja.livros[?(@.preco < 50)]', label: 'Livros abaixo de R$ 50' },
  { path: '$.loja.livros[?(@.isbn)]', label: 'Livros com ISBN' },
  {
    path: "$..livros[?(@.categoria === 'ficção')].titulo",
    label: 'Títulos de ficção',
  },
  { path: '$.loja.*', label: 'Tudo dentro de loja' },
  { path: '$..preco', label: 'Todos os preços' },
];

export const SAMPLE = `{
  "loja": {
    "livros": [
      { "categoria": "ficção", "autor": "Machado de Assis", "titulo": "Dom Casmurro", "preco": 34.9 },
      { "categoria": "ficção", "autor": "Clarice Lispector", "titulo": "A Hora da Estrela", "preco": 42.5, "isbn": "978-85-325-0812-1" },
      { "categoria": "não ficção", "autor": "Djamila Ribeiro", "titulo": "Pequeno Manual Antirracista", "preco": 29.9 },
      { "categoria": "ficção", "autor": "Itamar Vieira Junior", "titulo": "Torto Arado", "preco": 64.9, "isbn": "978-65-5114-001-2" }
    ],
    "bicicleta": { "cor": "vermelha", "preco": 1299.0 }
  }
}`;
