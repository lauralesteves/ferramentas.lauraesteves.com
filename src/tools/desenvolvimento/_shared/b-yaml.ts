import { parseAllDocuments, stringify } from 'yaml';

export interface YamlIssue {
  code: string;
  message: string;
  /** Mensagem original da biblioteca, em inglês. */
  detail: string;
  line: number;
  column: number;
  severity: 'erro' | 'aviso';
}

const MESSAGES: Record<string, string> = {
  ALIAS_PROPS: 'Âncora ou tag não pode ficar em um alias',
  BAD_ALIAS: 'Alias inválido',
  BAD_COLLECTION_TYPE: 'Tipo de coleção incompatível com a tag',
  BAD_DIRECTIVE: 'Diretiva inválida',
  BAD_DQ_ESCAPE: 'Escape inválido dentro de aspas duplas',
  BAD_INDENT: 'Indentação errada',
  BAD_PROP_ORDER: 'Âncora e tag na ordem errada',
  BAD_SCALAR_START: 'Valor começa com um caractere reservado (use aspas)',
  BLOCK_AS_IMPLICIT_KEY:
    'Mapa aninhado na mesma linha (falta quebra de linha ou a indentação está errada)',
  BLOCK_IN_FLOW: 'Bloco dentro de coleção entre colchetes ou chaves',
  DUPLICATE_KEY: 'Chave repetida',
  IMPOSSIBLE: 'Estrutura impossível de ler',
  KEY_OVER_1024_CHARS: 'Chave implícita com mais de 1024 caracteres',
  MISSING_CHAR: 'Falta um caractere (aspas, colchete ou chave sem fechar?)',
  MULTILINE_IMPLICIT_KEY:
    'Chave quebrada em mais de uma linha (falta ":" ou a indentação está errada)',
  MULTIPLE_ANCHORS: 'Mais de uma âncora no mesmo nó',
  MULTIPLE_DOCS: 'Mais de um documento onde só cabe um',
  MULTIPLE_TAGS: 'Mais de uma tag no mesmo nó',
  TAB_AS_INDENT: 'Tabulação usada como indentação (use espaços)',
  TAG_RESOLVE_FAILED: 'Tag não reconhecida',
  UNEXPECTED_TOKEN: 'Trecho inesperado',
};

export interface YamlAnalysis {
  docs: unknown[];
  errors: YamlIssue[];
  warnings: YamlIssue[];
}

type RawIssue = {
  code: string;
  message: string;
  linePos?: [{ line: number; col: number }, { line: number; col: number }?];
};

const toIssue = (
  raw: RawIssue,
  severity: YamlIssue['severity'],
): YamlIssue => ({
  code: raw.code,
  message: MESSAGES[raw.code] ?? raw.message.split(' at line')[0],
  detail: raw.message.split(' at line')[0],
  line: raw.linePos?.[0]?.line ?? 0,
  column: raw.linePos?.[0]?.col ?? 0,
  severity,
});

/** Lê um ou mais documentos YAML e devolve dados, erros e avisos com linha e coluna. */
export function analyzeYaml(text: string): YamlAnalysis {
  const documents = parseAllDocuments(text, { prettyErrors: true });
  const list = Array.isArray(documents) ? documents : [];
  const errors: YamlIssue[] = [];
  const warnings: YamlIssue[] = [];
  const docs: unknown[] = [];
  for (const doc of list) {
    for (const e of doc.errors) errors.push(toIssue(e as RawIssue, 'erro'));
    for (const w of doc.warnings)
      warnings.push(toIssue(w as RawIssue, 'aviso'));
    if (!doc.errors.length) {
      docs.push(doc.toJS({ maxAliasCount: 1000 }));
    }
  }
  // Documento vazio (só comentários) não conta como documento útil.
  return {
    docs: list.length === 1 && list[0].contents === null ? [] : docs,
    errors,
    warnings,
  };
}

export function toYaml(value: unknown, indent = 2): string {
  return stringify(value, { indent, lineWidth: 0 });
}

/** Trecho do texto em volta da linha com problema, com um ^ na coluna. */
export function excerpt(text: string, line: number, column: number): string {
  if (!line) return '';
  const lines = text.split(/\r?\n/);
  const from = Math.max(0, line - 2);
  const width = String(line).length + 1;
  const out: string[] = [];
  for (let i = from; i < Math.min(lines.length, line); i += 1) {
    out.push(`${String(i + 1).padStart(width)} | ${lines[i]}`);
  }
  out.push(`${' '.repeat(width)} | ${' '.repeat(Math.max(0, column - 1))}^`);
  return out.join('\n');
}
