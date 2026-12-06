import { analyzeYaml, toYaml, type YamlIssue } from '../_shared/b-yaml';

export interface YamlValidation {
  valid: boolean;
  documents: number;
  lines: number;
  rootTypes: string[];
  keys: number;
  depth: number;
  errors: YamlIssue[];
  warnings: YamlIssue[];
  /** YAML reformatado (só quando válido). */
  formatted: string;
}

export function typeName(value: unknown): string {
  if (value === null || value === undefined) return 'vazio';
  if (Array.isArray(value)) return 'lista';
  if (value instanceof Date) return 'data';
  if (typeof value === 'object') return 'mapa';
  if (typeof value === 'string') return 'texto';
  if (typeof value === 'number') return 'número';
  if (typeof value === 'boolean') return 'booleano';
  return typeof value;
}

/** Conta chaves de todos os mapas e a profundidade máxima. */
export function measure(
  value: unknown,
  level = 0,
): { keys: number; depth: number } {
  if (value === null || typeof value !== 'object' || value instanceof Date) {
    return { keys: 0, depth: level };
  }
  const children = Array.isArray(value) ? value : Object.values(value);
  let keys = Array.isArray(value) ? 0 : children.length;
  let depth = level + 1;
  for (const child of children) {
    const m = measure(child, level + 1);
    keys += m.keys;
    depth = Math.max(depth, m.depth);
  }
  return { keys, depth };
}

export function validateYaml(text: string, indent = 2): YamlValidation {
  const lines = text ? text.split(/\r?\n/).length : 0;
  const { docs, errors, warnings } = analyzeYaml(text);
  const valid = errors.length === 0;
  const stats = docs.reduce<{ keys: number; depth: number }>(
    (acc, d) => {
      const m = measure(d);
      return { keys: acc.keys + m.keys, depth: Math.max(acc.depth, m.depth) };
    },
    { keys: 0, depth: 0 },
  );
  return {
    valid,
    documents: docs.length,
    lines,
    rootTypes: docs.map(typeName),
    keys: stats.keys,
    depth: stats.depth,
    errors,
    warnings,
    formatted: valid ? docs.map((d) => toYaml(d, indent)).join('---\n') : '',
  };
}
