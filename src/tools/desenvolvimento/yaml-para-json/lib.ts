import { analyzeYaml, toYaml, type YamlIssue } from '../_shared/b-yaml';

export type Direction = 'yaml-json' | 'json-yaml';

export interface ConversionResult {
  output: string;
  errors: YamlIssue[];
  warnings: YamlIssue[];
  /** Erro de JSON (direção json-yaml). */
  jsonError?: { message: string; line?: number; column?: number };
}

/** Converte YAML em JSON. Vários documentos viram uma lista. */
export function yamlToJson(text: string, indent: number): ConversionResult {
  if (!text.trim()) return { output: '', errors: [], warnings: [] };
  const { docs, errors, warnings } = analyzeYaml(text);
  if (errors.length) return { output: '', errors, warnings };
  const value = docs.length === 1 ? docs[0] : docs;
  return {
    output: JSON.stringify(value ?? null, null, indent || undefined),
    errors,
    warnings,
  };
}

/** Posição (linha/coluna) de um erro de JSON.parse, quando o navegador informa. */
export function jsonErrorPosition(
  text: string,
  message: string,
): { line?: number; column?: number } {
  const lc = /line (\d+) column (\d+)/i.exec(message);
  if (lc) return { line: Number(lc[1]), column: Number(lc[2]) };
  const pos = /position (\d+)/i.exec(message);
  if (!pos) return {};
  const before = text.slice(0, Number(pos[1]));
  const lines = before.split('\n');
  return { line: lines.length, column: lines[lines.length - 1].length + 1 };
}

export function jsonToYaml(text: string, indent: number): ConversionResult {
  if (!text.trim()) return { output: '', errors: [], warnings: [] };
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (error) {
    const message = (error as Error).message;
    return {
      output: '',
      errors: [],
      warnings: [],
      jsonError: { message, ...jsonErrorPosition(text, message) },
    };
  }
  return { output: toYaml(value, indent || 2), errors: [], warnings: [] };
}

export function convert(text: string, direction: Direction, indent: number) {
  return direction === 'yaml-json'
    ? yamlToJson(text, indent)
    : jsonToYaml(text, indent);
}
