/** Montagem e checagem de robots.txt. */

export interface RobotsGroup {
  id: string;
  /** Um robô por linha (ex.: *, Googlebot). */
  userAgents: string;
  /** Um caminho por linha. */
  disallow: string;
  allow: string;
  /** Em segundos; o Google ignora, Bing e Yandex respeitam. */
  crawlDelay: string;
}

export interface RobotsConfig {
  groups: RobotsGroup[];
  sitemaps: string;
  comment: string;
}

const lines = (text: string) =>
  text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

let counter = 0;
export const newGroup = (partial: Partial<RobotsGroup> = {}): RobotsGroup => {
  counter += 1;
  return {
    id: `g${counter}`,
    userAgents: '*',
    disallow: '',
    allow: '',
    crawlDelay: '',
    ...partial,
  };
};

export function buildRobots(config: RobotsConfig): string {
  const out: string[] = [];
  for (const c of lines(config.comment))
    out.push(`# ${c.replace(/^#\s*/, '')}`);
  if (out.length) out.push('');
  config.groups.forEach((g, i) => {
    const agents = lines(g.userAgents);
    if (!agents.length) return;
    if (i > 0 && out.length && out[out.length - 1] !== '') out.push('');
    for (const a of agents) out.push(`User-agent: ${a}`);
    const allow = lines(g.allow);
    const disallow = lines(g.disallow);
    for (const p of allow) out.push(`Allow: ${p}`);
    for (const p of disallow) out.push(`Disallow: ${p}`);
    if (!allow.length && !disallow.length) out.push('Disallow:');
    const delay = g.crawlDelay.trim().replace(',', '.');
    if (delay) out.push(`Crawl-delay: ${delay}`);
  });
  const sitemaps = lines(config.sitemaps);
  if (sitemaps.length) {
    out.push('');
    for (const s of sitemaps) out.push(`Sitemap: ${s}`);
  }
  return `${out.join('\n').trim()}\n`;
}

export interface RobotsIssue {
  level: 'erro' | 'aviso';
  message: string;
}

export function checkRobots(config: RobotsConfig): RobotsIssue[] {
  const issues: RobotsIssue[] = [];
  const seenAgents = new Map<string, number>();
  config.groups.forEach((g, i) => {
    const n = i + 1;
    const agents = lines(g.userAgents);
    if (!agents.length) {
      issues.push({
        level: 'erro',
        message: `Grupo ${n}: informe pelo menos um robô (User-agent).`,
      });
    }
    for (const a of agents) {
      const key = a.toLowerCase();
      if (seenAgents.has(key)) {
        issues.push({
          level: 'aviso',
          message: `O robô "${a}" aparece nos grupos ${seenAgents.get(key)} e ${n}. Os robôs costumam juntar as regras, mas é mais claro deixar num grupo só.`,
        });
      } else seenAgents.set(key, n);
    }
    for (const p of [...lines(g.allow), ...lines(g.disallow)]) {
      if (!p.startsWith('/') && !p.startsWith('*')) {
        issues.push({
          level: 'erro',
          message: `Grupo ${n}: o caminho "${p}" deve começar com / (ex.: /admin/).`,
        });
      }
      if (/^https?:\/\//i.test(p)) {
        issues.push({
          level: 'erro',
          message: `Grupo ${n}: use só o caminho, sem domínio ("${p}").`,
        });
      }
    }
    if (
      agents.includes('*') &&
      lines(g.disallow).includes('/') &&
      !lines(g.allow).length
    ) {
      issues.push({
        level: 'aviso',
        message: `Grupo ${n}: "Disallow: /" para todos os robôs tira o site inteiro dos buscadores.`,
      });
    }
    const delay = g.crawlDelay.trim().replace(',', '.');
    if (delay && !(Number(delay) >= 0)) {
      issues.push({
        level: 'erro',
        message: `Grupo ${n}: Crawl-delay precisa ser um número de segundos.`,
      });
    } else if (delay) {
      issues.push({
        level: 'aviso',
        message: `Grupo ${n}: o Google ignora Crawl-delay (Bing e Yandex respeitam).`,
      });
    }
  });
  for (const s of lines(config.sitemaps)) {
    if (!/^https?:\/\/[^\s/]+\.[^\s/]+/i.test(s)) {
      issues.push({
        level: 'erro',
        message: `Sitemap precisa ser um endereço completo: "${s}".`,
      });
    }
  }
  return issues;
}

export const AI_BOTS = [
  'GPTBot',
  'ChatGPT-User',
  'OAI-SearchBot',
  'Google-Extended',
  'CCBot',
  'ClaudeBot',
  'anthropic-ai',
  'PerplexityBot',
  'Bytespider',
  'Applebot-Extended',
  'Meta-ExternalAgent',
];

export type PresetId = 'liberar' | 'bloquear' | 'wordpress' | 'ia' | 'loja';

export const PRESETS: {
  id: PresetId;
  label: string;
  build: () => RobotsGroup[];
}[] = [
  { id: 'liberar', label: 'Liberar tudo', build: () => [newGroup()] },
  {
    id: 'bloquear',
    label: 'Bloquear tudo',
    build: () => [newGroup({ disallow: '/' })],
  },
  {
    id: 'wordpress',
    label: 'WordPress',
    build: () => [
      newGroup({
        disallow: '/wp-admin/\n/?s=\n/search/',
        allow: '/wp-admin/admin-ajax.php',
      }),
    ],
  },
  {
    id: 'loja',
    label: 'Loja virtual',
    build: () => [
      newGroup({
        disallow:
          '/carrinho/\n/checkout/\n/minha-conta/\n/*?*orderby=\n/*?*filtro=',
      }),
    ],
  },
  {
    id: 'ia',
    label: 'Bloquear robôs de IA',
    build: () => [
      newGroup(),
      newGroup({ userAgents: AI_BOTS.join('\n'), disallow: '/' }),
    ],
  },
];
