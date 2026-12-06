/** Montagem e análise de Content-Security-Policy. */

export interface DirectiveInfo {
  name: string;
  description: string;
  /** Diretivas que não funcionam na meta tag. */
  noMeta?: boolean;
  common?: boolean;
}

export const DIRECTIVES: DirectiveInfo[] = [
  {
    name: 'default-src',
    description: 'Padrão para tudo que não tiver diretiva própria.',
    common: true,
  },
  {
    name: 'script-src',
    description: 'De onde podem vir scripts.',
    common: true,
  },
  { name: 'style-src', description: 'Folhas de estilo e CSS.', common: true },
  { name: 'img-src', description: 'Imagens e favicons.', common: true },
  { name: 'font-src', description: 'Fontes (@font-face).', common: true },
  {
    name: 'connect-src',
    description: 'fetch, XHR, WebSocket e EventSource.',
    common: true,
  },
  {
    name: 'frame-src',
    description: 'Páginas que podem ser abertas em iframes.',
  },
  { name: 'media-src', description: 'Áudio e vídeo.' },
  {
    name: 'object-src',
    description: 'Plugins (<object>, <embed>). Use none.',
    common: true,
  },
  { name: 'worker-src', description: 'Web workers e service workers.' },
  { name: 'manifest-src', description: 'Manifesto do app (PWA).' },
  {
    name: 'base-uri',
    description: 'Valores permitidos na tag <base>.',
    common: true,
  },
  {
    name: 'form-action',
    description: 'Para onde formulários podem enviar dados.',
    common: true,
  },
  {
    name: 'frame-ancestors',
    description:
      'Quem pode colocar seu site num iframe (substitui X-Frame-Options).',
    noMeta: true,
    common: true,
  },
  {
    name: 'report-uri',
    description: 'Endereço que recebe relatórios de violação (antigo).',
    noMeta: true,
  },
  {
    name: 'report-to',
    description: 'Grupo de relatórios (Reporting API).',
    noMeta: true,
  },
];

export const KEYWORDS = [
  "'self'",
  "'none'",
  "'unsafe-inline'",
  "'unsafe-eval'",
  "'strict-dynamic'",
  "'wasm-unsafe-eval'",
  'data:',
  'blob:',
  'https:',
] as const;

export interface DirectiveState {
  keywords: string[];
  custom: string;
}

export interface CspState {
  directives: Record<string, DirectiveState>;
  upgradeInsecure: boolean;
}

const QUOTED = new Set([
  'self',
  'none',
  'unsafe-inline',
  'unsafe-eval',
  'strict-dynamic',
  'unsafe-hashes',
  'wasm-unsafe-eval',
  'report-sample',
]);

/** Coloca aspas em palavras-chave, nonces e hashes digitados sem elas. */
export function normalizeSource(token: string): string {
  const t = token.trim();
  if (!t) return '';
  const bare = t.replace(/^'|'$/g, '');
  if (QUOTED.has(bare.toLowerCase())) return `'${bare.toLowerCase()}'`;
  if (/^(nonce-|sha256-|sha384-|sha512-)/i.test(bare)) return `'${bare}'`;
  return t;
}

export function sourcesOf(state: DirectiveState): string[] {
  const custom = state.custom
    .split(/[\s,]+/)
    .map(normalizeSource)
    .filter(Boolean);
  const all = [...state.keywords, ...custom];
  return all.filter((s, i) => all.indexOf(s) === i);
}

export function buildPolicy(state: CspState, forMeta = false): string {
  const parts: string[] = [];
  for (const d of DIRECTIVES) {
    if (forMeta && d.noMeta) continue;
    const s = state.directives[d.name];
    if (!s) continue;
    const sources = sourcesOf(s);
    if (!sources.length) continue;
    // 'none' não pode conviver com outras fontes
    const final = sources.includes("'none'") ? ["'none'"] : sources;
    parts.push(`${d.name} ${final.join(' ')}`);
  }
  if (state.upgradeInsecure) parts.push('upgrade-insecure-requests');
  return parts.join('; ');
}

export interface CspOutputs {
  policy: string;
  header: string;
  meta: string;
  nginx: string;
  apache: string;
}

export function buildOutputs(state: CspState, reportOnly: boolean): CspOutputs {
  const name = reportOnly
    ? 'Content-Security-Policy-Report-Only'
    : 'Content-Security-Policy';
  const policy = buildPolicy(state);
  const metaPolicy = buildPolicy(state, true);
  const esc = (s: string) => s.replace(/"/g, '&quot;');
  return {
    policy,
    header: `${name}: ${policy}`,
    meta: reportOnly
      ? ''
      : `<meta http-equiv="Content-Security-Policy" content="${esc(metaPolicy)}">`,
    nginx: `add_header ${name} "${policy}" always;`,
    apache: `Header always set ${name} "${policy}"`,
  };
}

export interface CspWarning {
  level: 'alto' | 'médio' | 'info';
  message: string;
}

export function analyze(state: CspState): CspWarning[] {
  const w: CspWarning[] = [];
  const get = (name: string) => {
    const s = state.directives[name];
    return s ? sourcesOf(s) : [];
  };
  const script = get('script-src').length
    ? get('script-src')
    : get('default-src');
  const style = get('style-src').length ? get('style-src') : get('default-src');

  if (!get('default-src').length) {
    w.push({
      level: 'médio',
      message:
        'Sem default-src: tudo que não tiver diretiva própria fica liberado.',
    });
  }
  if (
    script.includes("'unsafe-inline'") &&
    !script.includes("'strict-dynamic'") &&
    !script.some((s) => /^'(nonce|sha\d+)-/.test(s))
  ) {
    w.push({
      level: 'alto',
      message:
        "'unsafe-inline' em scripts anula boa parte da proteção contra XSS. Prefira nonces ou hashes.",
    });
  }
  if (script.includes("'unsafe-eval'")) {
    w.push({
      level: 'alto',
      message:
        "'unsafe-eval' permite eval() e new Function(), comuns em ataques.",
    });
  }
  if (script.includes('data:')) {
    w.push({
      level: 'alto',
      message: 'data: em scripts permite injetar código pela própria URL.',
    });
  }
  for (const d of DIRECTIVES) {
    const s = get(d.name);
    if (s.includes('*')) {
      w.push({
        level: 'alto',
        message: `${d.name} com * aceita qualquer domínio.`,
      });
    }
    if (
      s.includes('https:') &&
      ['script-src', 'default-src'].includes(d.name)
    ) {
      w.push({
        level: 'médio',
        message: `${d.name} com https: aceita scripts de qualquer site com HTTPS.`,
      });
    }
    if (s.some((x) => x.startsWith('http://'))) {
      w.push({
        level: 'médio',
        message: `${d.name} tem endereço http://, que pode ser interceptado.`,
      });
    }
    if (s.includes("'none'") && s.length > 1) {
      w.push({
        level: 'info',
        message: `${d.name}: 'none' foi mantido e as outras fontes foram ignoradas.`,
      });
    }
  }
  if (style.includes("'unsafe-inline'")) {
    w.push({
      level: 'info',
      message:
        "'unsafe-inline' em estilos é comum, mas permite injeção de CSS.",
    });
  }
  const object = get('object-src').length
    ? get('object-src')
    : get('default-src');
  if (!object.includes("'none'")) {
    w.push({
      level: 'médio',
      message: "Defina object-src 'none' para bloquear plugins antigos.",
    });
  }
  if (!get('base-uri').length) {
    w.push({
      level: 'médio',
      message:
        "Defina base-uri 'self' (ou 'none'): base-uri não herda de default-src.",
    });
  }
  if (!get('frame-ancestors').length) {
    w.push({
      level: 'info',
      message:
        'Sem frame-ancestors, seu site pode ser colocado em iframes de outros (clickjacking).',
    });
  }
  return w;
}

const d = (keywords: string[] = [], custom = ''): DirectiveState => ({
  keywords,
  custom,
});

export const PRESETS: { id: string; label: string; state: () => CspState }[] = [
  {
    id: 'estrito',
    label: 'Estrito',
    state: () => ({
      upgradeInsecure: true,
      directives: {
        'default-src': d(["'self'"]),
        'object-src': d(["'none'"]),
        'base-uri': d(["'self'"]),
        'form-action': d(["'self'"]),
        'frame-ancestors': d(["'none'"]),
      },
    }),
  },
  {
    id: 'analytics',
    label: 'Com Google Analytics e Fonts',
    state: () => ({
      upgradeInsecure: true,
      directives: {
        'default-src': d(["'self'"]),
        'script-src': d(["'self'"], 'https://www.googletagmanager.com'),
        'style-src': d(
          ["'self'", "'unsafe-inline'"],
          'https://fonts.googleapis.com',
        ),
        'font-src': d(["'self'"], 'https://fonts.gstatic.com'),
        'img-src': d(
          ["'self'", 'data:'],
          'https://www.google-analytics.com https://www.googletagmanager.com',
        ),
        'connect-src': d(
          ["'self'"],
          'https://*.google-analytics.com https://*.analytics.google.com',
        ),
        'object-src': d(["'none'"]),
        'base-uri': d(["'self'"]),
        'form-action': d(["'self'"]),
        'frame-ancestors': d(["'self'"]),
      },
    }),
  },
  {
    id: 'basico',
    label: 'Básico (só o próprio site)',
    state: () => ({
      upgradeInsecure: false,
      directives: {
        'default-src': d(["'self'"]),
        'img-src': d(["'self'", 'data:']),
      },
    }),
  },
];
