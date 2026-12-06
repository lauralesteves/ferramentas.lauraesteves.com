/** Minificação de JavaScript com terser, carregado só quando a ferramenta é usada. */

export interface JsMinifyOptions {
  compress: boolean;
  mangle: boolean;
  /** Trata o código como módulo ES (permite import/export e top-level await). */
  module: boolean;
  /** Mantém comentários /*! ... *\/ e @license. */
  keepLicense: boolean;
  /** Remove console.* e debugger. */
  dropConsole: boolean;
}

export const defaultOptions: JsMinifyOptions = {
  compress: true,
  mangle: true,
  module: false,
  keepLicense: true,
  dropConsole: false,
};

export interface JsMinifyResult {
  code: string;
  error?: { message: string; line?: number; column?: number };
}

const translateError = (message: string): string =>
  message
    .replace(/^Unexpected token/, 'Símbolo inesperado')
    .replace(/^Unterminated string constant/, 'Texto (string) sem fechar')
    .replace(/^Unterminated template/, 'Template sem fechar')
    .replace(/^Unexpected character/, 'Caractere inesperado')
    .replace(/^Invalid assignment/, 'Atribuição inválida')
    .replace(/^Unterminated regular expression/, 'Expressão regular sem fechar')
    .replace(/^Unterminated comment/, 'Comentário sem fechar');

export async function minifyJs(
  code: string,
  options: JsMinifyOptions,
): Promise<JsMinifyResult> {
  if (!code.trim()) return { code: '' };
  const { minify } = await import('terser');
  try {
    const result = await minify(code, {
      module: options.module,
      compress: options.compress
        ? {
            drop_console: options.dropConsole,
            drop_debugger: options.dropConsole,
            passes: 2,
          }
        : false,
      mangle: options.mangle,
      format: { comments: options.keepLicense ? 'some' : false },
    });
    return { code: result.code ?? '' };
  } catch (error) {
    const e = error as { message?: string; line?: number; col?: number };
    return {
      code: '',
      error: {
        message: translateError(e.message ?? String(error)),
        line: e.line,
        column: e.col === undefined ? undefined : e.col + 1,
      },
    };
  }
}
