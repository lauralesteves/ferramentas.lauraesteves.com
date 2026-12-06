/** Embelezador multilinguagem. Cada formatador é carregado só quando usado. */

export type Language =
  | 'json'
  | 'javascript'
  | 'typescript'
  | 'css'
  | 'scss'
  | 'html'
  | 'xml'
  | 'sql';

export const LANGUAGES: { value: Language; label: string }[] = [
  { value: 'json', label: 'JSON' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'css', label: 'CSS' },
  { value: 'scss', label: 'SCSS' },
  { value: 'html', label: 'HTML' },
  { value: 'xml', label: 'XML' },
  { value: 'sql', label: 'SQL' },
];

export interface BeautifyOptions {
  indent: '2' | '4' | 'tab';
  printWidth: number;
  singleQuote: boolean;
  semi: boolean;
}

export class BeautifyError extends Error {
  constructor(
    message: string,
    readonly line?: number,
    readonly column?: number,
  ) {
    super(message);
  }
}

const PARSER: Partial<Record<Language, string>> = {
  json: 'json',
  javascript: 'babel',
  typescript: 'typescript',
  css: 'css',
  scss: 'scss',
  html: 'html',
};

async function loadPlugins(language: Language) {
  switch (language) {
    case 'json':
    case 'javascript':
      return Promise.all([
        import('prettier/plugins/babel'),
        import('prettier/plugins/estree'),
      ]);
    case 'typescript':
      return Promise.all([
        import('prettier/plugins/typescript'),
        import('prettier/plugins/estree'),
      ]);
    case 'css':
    case 'scss':
      return Promise.all([import('prettier/plugins/postcss')]);
    case 'html':
      // HTML com <script> e <style> precisa dos outros plugins também.
      return Promise.all([
        import('prettier/plugins/html'),
        import('prettier/plugins/babel'),
        import('prettier/plugins/estree'),
        import('prettier/plugins/postcss'),
      ]);
    default:
      return [];
  }
}

/** Primeira linha útil da mensagem do Prettier, sem o trecho de código. */
export function cleanPrettierMessage(message: string): string {
  const first = message.split('\n')[0] ?? message;
  return first.replace(/\s*\(\d+:\d+\)\s*$/, '').trim();
}

export async function beautify(
  code: string,
  language: Language,
  options: BeautifyOptions,
): Promise<string> {
  const indentText =
    options.indent === 'tab' ? '\t' : ' '.repeat(Number(options.indent));
  if (language === 'xml') {
    const { formatXml, validateXml } = await import('../_shared/a-xml');
    const error = validateXml(code);
    if (error) throw new BeautifyError(error.message, error.line, error.column);
    return formatXml(code, { indent: indentText });
  }
  if (language === 'sql') {
    const { format } = await import('sql-formatter');
    try {
      return format(code, {
        language: 'sql',
        keywordCase: 'upper',
        tabWidth: options.indent === '4' ? 4 : 2,
        useTabs: options.indent === 'tab',
      });
    } catch (error) {
      const msg = (error as Error).message;
      const pos = /line (\d+) column (\d+)/i.exec(msg);
      throw new BeautifyError(
        'Não consegui entender o SQL.',
        pos ? Number(pos[1]) : undefined,
        pos ? Number(pos[2]) : undefined,
      );
    }
  }
  const [prettier, plugins] = await Promise.all([
    import('prettier/standalone'),
    loadPlugins(language),
  ]);
  try {
    const out = await prettier.format(code, {
      parser: PARSER[language],
      plugins: plugins.map((p) => ('default' in p ? p.default : p)) as never,
      printWidth: options.printWidth,
      tabWidth: options.indent === '4' ? 4 : 2,
      useTabs: options.indent === 'tab',
      singleQuote: options.singleQuote,
      semi: options.semi,
    });
    return out.replace(/\n$/, '');
  } catch (error) {
    const e = error as Error & {
      loc?: { start?: { line?: number; column?: number } };
    };
    throw new BeautifyError(
      cleanPrettierMessage(e.message),
      e.loc?.start?.line,
      e.loc?.start?.column,
    );
  }
}

/** Palpite da linguagem pelo conteúdo, para quem cola sem escolher. */
export function guessLanguage(code: string): Language | null {
  const s = code.trim();
  if (!s) return null;
  if (/^[[{]/.test(s)) {
    try {
      JSON.parse(s);
      return 'json';
    } catch {
      /* segue tentando */
    }
  }
  if (/^<\?xml/i.test(s)) return 'xml';
  if (/^<!doctype html|^<html|<(div|body|head|p|span|script)\b/i.test(s))
    return 'html';
  if (/^</.test(s)) return 'xml';
  if (/^(select|insert|update|delete|with|create|alter|drop)\b/i.test(s))
    return 'sql';
  if (
    !/\b(function|const|let|var|return|import|export)\b|=>/.test(s) &&
    /^[^{}()]*\{[^{}]*:/m.test(s)
  )
    return /\$[\w-]+\s*:|@mixin|&:/.test(s) ? 'scss' : 'css';
  if (/\b(interface|type)\s+\w+\s*[={<]|:\s*(string|number|boolean)\b/.test(s))
    return 'typescript';
  return 'javascript';
}
