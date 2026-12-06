import { minify, syntax } from 'csso';

export interface CssMinifyOptions {
  /** Mescla regras e propriedades repetidas (mais economia, muda a ordem). */
  restructure: boolean;
  /** Mantém comentários /*! ... *\/ (licenças). */
  keepLicense: boolean;
}

export const defaultOptions: CssMinifyOptions = {
  restructure: true,
  keepLicense: true,
};

export interface CssProblem {
  message: string;
  line: number;
  column: number;
}

const MESSAGES: Record<string, string> = {
  'Selector is expected': 'Seletor esperado',
  'Identifier is expected': 'Identificador esperado',
  'Colon is expected': 'Faltam os dois-pontos (:)',
  'Semicolon or block is expected': 'Falta ponto e vírgula ou bloco',
  'RightCurlyBracket is expected': 'Falta fechar a chave (})',
  'LeftCurlyBracket is expected': 'Falta abrir a chave ({)',
  'Unexpected input': 'Trecho inesperado',
};

const translate = (message: string) => MESSAGES[message] ?? message;

/** Procura erros de sintaxe que o minificador descartaria em silêncio. */
export function findProblems(css: string): CssProblem[] {
  const problems: CssProblem[] = [];
  try {
    syntax.parse(css, {
      positions: true,
      onParseError: (error: {
        message: string;
        line?: number;
        column?: number;
      }) => {
        problems.push({
          message: translate(error.message),
          line: error.line ?? 0,
          column: error.column ?? 0,
        });
      },
    });
  } catch (error) {
    problems.push({ message: (error as Error).message, line: 0, column: 0 });
  }
  const open = (css.replace(/\/\*[\s\S]*?\*\//g, '').match(/{/g) ?? []).length;
  const close = (css.replace(/\/\*[\s\S]*?\*\//g, '').match(/}/g) ?? []).length;
  if (open > close && !problems.length) {
    problems.push({ message: 'Há chaves { sem fechar', line: 0, column: 0 });
  }
  return problems;
}

export interface CssMinifyResult {
  css: string;
  problems: CssProblem[];
  error?: string;
}

export function minifyCss(
  css: string,
  options: CssMinifyOptions,
): CssMinifyResult {
  if (!css.trim()) return { css: '', problems: [] };
  try {
    const result = minify(css, {
      restructure: options.restructure,
      comments: options.keepLicense ? 'exclamation' : false,
    });
    return { css: result.css, problems: findProblems(css) };
  } catch (error) {
    return { css: '', problems: [], error: (error as Error).message };
  }
}
