/** Converte uma lista "origem destino" em regras de redirecionamento do Nginx. */

export type Mode = 'location' | 'rewrite' | 'map';
export type Status = 301 | 302 | 307 | 308;

export interface RedirectRule {
  line: number;
  from: string;
  to: string;
  status: Status;
}

export interface ParseIssue {
  line: number;
  level: 'erro' | 'aviso';
  message: string;
}

export interface RedirectOptions {
  mode: Mode;
  status: Status;
  /** Aceita a origem com ou sem barra no final. */
  trailingSlash: boolean;
  /** Ignora maiúsculas/minúsculas na origem. */
  caseInsensitive: boolean;
  /** Repassa a query string original para o destino (rewrite). */
  keepQuery: boolean;
}

export const defaultOptions: RedirectOptions = {
  mode: 'location',
  status: 301,
  trailingSlash: true,
  caseInsensitive: false,
  keepQuery: true,
};

const STATUSES = new Set([301, 302, 307, 308]);

/** "https://site.com/a?b=1" → "/a?b=1"; "/a" fica igual. */
export function pathOf(input: string): string | null {
  const text = input.trim();
  if (text.startsWith('/')) return text;
  try {
    const url = new URL(text);
    return `${url.pathname}${url.search}`;
  } catch {
    return null;
  }
}

export function parseLines(
  text: string,
  defaultStatus: Status,
): { rules: RedirectRule[]; issues: ParseIssue[] } {
  const rules: RedirectRule[] = [];
  const issues: ParseIssue[] = [];
  const seen = new Map<string, number>();
  text.split(/\r?\n/).forEach((raw, idx) => {
    const line = idx + 1;
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const parts = trimmed.split(/\s*(?:->|=>|→)\s*|[\s,;]+/).filter(Boolean);
    if (parts.length < 2) {
      issues.push({ line, level: 'erro', message: 'Falta o destino.' });
      return;
    }
    const [fromRaw, toRaw, statusRaw] = parts;
    const from = pathOf(fromRaw);
    if (!from) {
      issues.push({
        line,
        level: 'erro',
        message: `Origem "${fromRaw}" deve ser um caminho (/pagina) ou endereço completo.`,
      });
      return;
    }
    const to = toRaw.trim();
    if (!to.startsWith('/') && !/^https?:\/\//i.test(to)) {
      issues.push({
        line,
        level: 'erro',
        message: `Destino "${to}" deve começar com / ou https://.`,
      });
      return;
    }
    let status = defaultStatus;
    if (statusRaw !== undefined) {
      const n = Number(statusRaw);
      if (STATUSES.has(n)) status = n as Status;
      else {
        issues.push({
          line,
          level: 'aviso',
          message: `Código "${statusRaw}" ignorado; usando ${defaultStatus}.`,
        });
      }
    }
    if (from === to) {
      issues.push({
        line,
        level: 'erro',
        message: 'Origem e destino iguais criam um loop.',
      });
      return;
    }
    const key = from.toLowerCase();
    if (seen.has(key)) {
      issues.push({
        line,
        level: 'aviso',
        message: `Origem repetida (já está na linha ${seen.get(key)}). Vale a primeira.`,
      });
      return;
    }
    seen.set(key, line);
    rules.push({ line, from, to, status });
  });

  // Cadeias: destino de uma regra é origem de outra.
  const origins = new Map(rules.map((r) => [r.from.toLowerCase(), r]));
  for (const r of rules) {
    const target = pathOf(r.to)?.toLowerCase();
    const nextRule = target ? origins.get(target) : undefined;
    if (nextRule && r.to.startsWith('/')) {
      issues.push({
        line: r.line,
        level: 'aviso',
        message: `Redirecionamento em cadeia: ${r.from} → ${r.to} → ${nextRule.to}. Aponte direto para o destino final.`,
      });
    }
  }
  return { rules, issues };
}

/** Escapa caracteres especiais de regex (PCRE). */
export function escapeRegex(path: string): string {
  return path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Coloca aspas se o valor tiver espaço, ; ou chaves. */
const quote = (s: string) =>
  /[\s;{}"'#]/.test(s) ? `"${s.replace(/"/g, '\\"')}"` : s;

function originRegex(from: string, options: RedirectOptions): string {
  const [path] = from.split('?');
  const base = path.length > 1 ? path.replace(/\/$/, '') : path;
  const slash = options.trailingSlash && base !== '/' ? '/?' : '';
  return `^${escapeRegex(base)}${slash}$`;
}

export function buildLocation(
  rules: RedirectRule[],
  options: RedirectOptions,
): string {
  return rules
    .map((r) => {
      const [path] = r.from.split('?');
      const useRegex = options.trailingSlash || options.caseInsensitive;
      const matcher = useRegex
        ? `${options.caseInsensitive ? '~*' : '~'} ${quote(originRegex(path, options))}`
        : `= ${quote(path)}`;
      return `location ${matcher} {\n    return ${r.status} ${quote(r.to)};\n}`;
    })
    .join('\n\n');
}

export function buildRewrite(
  rules: RedirectRule[],
  options: RedirectOptions,
): string {
  return rules
    .map((r) => {
      const flag =
        r.status === 301 || r.status === 308 ? 'permanent' : 'redirect';
      const regex = originRegex(r.from, options);
      const pattern = options.caseInsensitive ? `(?i)${regex}` : regex;
      // "?" no fim do destino impede o nginx de repassar a query string original
      const dest = options.keepQuery || r.to.includes('?') ? r.to : `${r.to}?`;
      const note =
        r.status === 307 || r.status === 308
          ? `  # rewrite só gera 301/302; use o modo location para ${r.status}`
          : '';
      return `rewrite ${quote(pattern)} ${quote(dest)} ${flag};${note}`;
    })
    .join('\n');
}

export function buildMap(
  rules: RedirectRule[],
  options: RedirectOptions,
): string {
  const useRequestUri = rules.some((r) => r.from.includes('?'));
  const variable = useRequestUri ? '$request_uri' : '$uri';
  const byStatus = new Map<Status, RedirectRule[]>();
  for (const r of rules) {
    byStatus.set(r.status, [...(byStatus.get(r.status) ?? []), r]);
  }
  const maps: string[] = [];
  const ifs: string[] = [];
  for (const [status, list] of byStatus) {
    const name =
      byStatus.size > 1 ? `$redirect_${status}` : '$redirect_destino';
    const lines = list.map((r) => {
      const key =
        options.trailingSlash || options.caseInsensitive
          ? `${options.caseInsensitive ? '~*' : '~'}${originRegex(r.from, options)}`
          : r.from;
      return `    ${quote(key)} ${quote(r.to)};`;
    });
    maps.push(
      `map ${variable} ${name} {\n    default "";\n${lines.join('\n')}\n}`,
    );
    ifs.push(`    if (${name}) {\n        return ${status} ${name};\n    }`);
  }
  return `# Dentro do bloco http { }, fora do server:
${maps.join('\n\n')}

# Dentro do bloco server { }:
server {
    # ...
${ifs.join('\n')}
}`;
}

export function buildNginx(text: string, options: RedirectOptions) {
  const { rules, issues } = parseLines(text, options.status);
  if (options.mode === 'location' && rules.some((r) => r.from.includes('?'))) {
    issues.push({
      line: 0,
      level: 'aviso',
      message:
        'location ignora a query string (?a=1). Use o modo map para redirecionar por query.',
    });
  }
  if (options.mode === 'rewrite' && rules.some((r) => r.from.includes('?'))) {
    issues.push({
      line: 0,
      level: 'aviso',
      message:
        'rewrite não enxerga a query string da origem. Use o modo map para isso.',
    });
  }
  let config = '';
  if (rules.length) {
    if (options.mode === 'location') config = buildLocation(rules, options);
    else if (options.mode === 'rewrite') config = buildRewrite(rules, options);
    else config = buildMap(rules, options);
  }
  return { config, rules, issues: issues.sort((a, b) => a.line - b.line) };
}
