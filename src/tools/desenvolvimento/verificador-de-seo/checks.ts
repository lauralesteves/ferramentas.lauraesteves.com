/** PageFacts + URL + palavra-chave -> Result[]. Puro, roda no Node. */

import { validateLang } from '../gerador-de-hreflang/lib';
import type { PageFacts } from './extract';
import { normalize, words } from './text';

export type Severity = 'critical' | 'warning' | 'tip';
export type CategoryKey =
  | 'indexing'
  | 'meta'
  | 'content'
  | 'links'
  | 'images'
  | 'technical';
/** `na`: o teste não se aplica (ex.: palavra-chave sem palavra-chave) e sai da nota. */
export type Status = 'pass' | 'fail' | 'na';

export interface Result {
  id: string;
  category: CategoryKey;
  /** Nome curto do teste. */
  title: string;
  /** Gravidade quando falha. */
  severity: Severity;
  /** Peso do teste na nota da categoria. */
  weight: number;
  status: Status;
  /** Pontos perdidos (0 quando passa; pode ser menor que o peso). */
  lost: number;
  /** "O que encontramos". */
  found: string;
  /** "Como corrigir" (só quando falha). */
  fix?: string;
  /** Slug da ferramenta do catálogo que ajuda a corrigir. */
  tool?: string;
  /** Detalhes: links, imagens, erros etc. */
  items?: string[];
}

export interface CheckInput {
  facts: PageFacts;
  url?: string;
  keyword?: string;
}

export const CATEGORIES: { key: CategoryKey; label: string; weight: number }[] =
  [
    { key: 'indexing', label: 'Indexabilidade', weight: 20 },
    { key: 'meta', label: 'Meta e social', weight: 20 },
    { key: 'content', label: 'Conteúdo', weight: 25 },
    { key: 'links', label: 'Links', weight: 10 },
    { key: 'images', label: 'Imagens', weight: 10 },
    { key: 'technical', label: 'Técnico', weight: 15 },
  ];

export const SEVERITY_LABEL: Record<Severity, string> = {
  critical: 'Crítico',
  warning: 'Aviso',
  tip: 'Dica',
};

const SEVERITY_ORDER: Record<Severity, number> = {
  critical: 0,
  warning: 1,
  tip: 2,
};

export const TITLE_MIN = 30;
export const TITLE_MAX = 60;
export const DESCRIPTION_MIN = 120;
export const DESCRIPTION_MAX = 160;
export const MIN_WORDS = 300;
export const MAX_DENSITY = 0.03;
export const MAX_HTML_BYTES = 500 * 1024;
export const MAX_URL_LENGTH = 75;

const MAX_ITEMS = 20;

/** Lê a URL digitada. Sem esquema, assume https://. */
export function parsePageUrl(input?: string): URL | null {
  const text = input?.trim();
  if (!text || text.startsWith('/')) return null;
  try {
    const url = new URL(
      /^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`,
    );
    return /^https?:$/.test(url.protocol) ? url : null;
  } catch {
    return null;
  }
}

const isAbsolute = (href: string) => /^https?:\/\//i.test(href);

const stripWww = (host: string) => host.toLowerCase().replace(/^www\./, '');

/** Compara URLs ignorando #fragmento, barra final e caixa do domínio. */
function sameUrl(a: string, b: string): boolean {
  try {
    const ua = new URL(a);
    const ub = new URL(b);
    const key = (u: URL) =>
      `${u.protocol}//${u.host.toLowerCase()}${u.pathname.replace(/\/+$/, '')}${u.search}`;
    return key(ua) === key(ub);
  } catch {
    return a === b;
  }
}

const escapeRe = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Regex que acha a palavra-chave (já normalizada) como termo inteiro. */
function keywordRe(keyword: string, flags = 'u'): RegExp {
  const body = keyword.split(/\s+/).map(escapeRe).join('\\s+');
  return new RegExp(`(?<![\\p{L}\\p{N}])${body}(?![\\p{L}\\p{N}])`, flags);
}

const list = (items: string[]) =>
  items.length > MAX_ITEMS
    ? [...items.slice(0, MAX_ITEMS), `e mais ${items.length - MAX_ITEMS}`]
    : items;

const quote = (text: string) => `“${text}”`;

const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

const VAGUE = new Set([
  'clique aqui',
  'clique',
  'saiba mais',
  'leia mais',
  'veja mais',
  'aqui',
  'mais',
  'click here',
  'read more',
  'learn more',
  'here',
  'more',
]);

/** Página que parece SPA: quase nenhum texto e vários scripts. */
export function looksLikeSpa(facts: PageFacts): boolean {
  return words(facts.bodyText).length < 50 && facts.scriptCount >= 3;
}

/** Tipos (`@type`) encontrados num bloco JSON-LD, inclusive dentro de `@graph`. */
export function jsonLdTypes(data: unknown): string[] {
  const types: string[] = [];
  const visit = (node: unknown) => {
    if (Array.isArray(node)) {
      for (const n of node) visit(n);
      return;
    }
    if (!node || typeof node !== 'object') return;
    const obj = node as Record<string, unknown>;
    const type = obj['@type'];
    if (typeof type === 'string') types.push(type);
    else if (Array.isArray(type)) {
      for (const t of type) if (typeof t === 'string') types.push(t);
    }
    if (obj['@graph']) visit(obj['@graph']);
  };
  visit(data);
  return types;
}

export function runChecks({ facts, url, keyword }: CheckInput): Result[] {
  const results: Result[] = [];
  const pageUrl = parsePageUrl(url);
  const kw = normalize(keyword ?? '').replace(/\s+/g, ' ');

  const meta = (key: string) =>
    facts.metas.find((m) => m.key === key)?.content ?? '';
  const hasMeta = (key: string) => facts.metas.some((m) => m.key === key);

  type Base = Pick<Result, 'id' | 'category' | 'title' | 'severity' | 'weight'>;
  const pass = (
    base: Base,
    found: string,
    extra: Partial<Result> = {},
  ): void => {
    results.push({ ...base, status: 'pass', lost: 0, found, ...extra });
  };
  const fail = (
    base: Base,
    found: string,
    fix: string,
    extra: Partial<Result> = {},
  ): void => {
    results.push({
      ...base,
      status: 'fail',
      lost: base.weight,
      found,
      fix,
      ...extra,
    });
  };
  const na = (base: Base, found: string): void => {
    results.push({ ...base, status: 'na', lost: 0, found });
  };

  // Indexabilidade ---------------------------------------------------------

  {
    const base: Base = {
      id: 'noindex',
      category: 'indexing',
      title: 'Página liberada para indexação',
      severity: 'critical',
      weight: 15,
    };
    const blocked = ['robots', 'googlebot'].filter((key) =>
      facts.metas.some(
        (m) => m.key === key && /\b(noindex|none)\b/i.test(m.content),
      ),
    );
    if (blocked.length) {
      fail(
        base,
        `A meta ${blocked.map((b) => `name="${b}"`).join(' e ')} pede para não indexar (noindex). O Google não vai mostrar esta página.`,
        'Se a página deve aparecer no Google, remova o noindex da meta robots (e do cabeçalho X-Robots-Tag, se houver). Para bloquear só o rastreamento de áreas inteiras, use o robots.txt.',
        { tool: 'gerador-de-robots-txt' },
      );
    } else {
      pass(base, 'Nenhuma meta robots com noindex.');
    }
  }

  let canonicalUrl: URL | null = null;
  {
    const base: Base = {
      id: 'canonical',
      category: 'indexing',
      title: 'Link canonical',
      severity: 'warning',
      weight: 5,
    };
    const list_ = facts.canonicals;
    if (list_.length === 0) {
      fail(
        base,
        'Não há <link rel="canonical">.',
        'Adicione no <head> um <link rel="canonical" href="https://..."> com o endereço absoluto e definitivo desta página. Isso evita que versões com parâmetros ou com e sem www dividam a relevância.',
      );
    } else if (list_.length > 1) {
      fail(
        base,
        `Há ${list_.length} links canonical. Com mais de um, o Google ignora todos.`,
        'Deixe só um <link rel="canonical"> por página.',
        { items: list(list_) },
      );
    } else if (!isAbsolute(list_[0])) {
      fail(
        base,
        `O canonical ${quote(list_[0] || '(vazio)')} não é um endereço absoluto.`,
        'Use o endereço completo, com https:// e domínio.',
      );
    } else {
      canonicalUrl = parsePageUrl(list_[0]);
      if (pageUrl && !sameUrl(list_[0], pageUrl.href)) {
        fail(
          base,
          `O canonical aponta para outra URL: ${list_[0]}. O Google tende a indexar aquela no lugar desta.`,
          'Se esta página deve aparecer no Google, faça o canonical apontar para ela mesma. Se ela é mesmo uma cópia, está certo assim.',
        );
      } else {
        pass(base, `Canonical único e absoluto: ${list_[0]}`);
      }
    }
  }

  {
    const base: Base = {
      id: 'lang',
      category: 'indexing',
      title: 'Idioma da página (<html lang>)',
      severity: 'tip',
      weight: 2,
    };
    if (facts.lang) pass(base, `Idioma declarado: ${facts.lang}.`);
    else
      fail(
        base,
        'O <html> não tem o atributo lang.',
        'Declare o idioma, por exemplo <html lang="pt-BR">. Ajuda buscadores e leitores de tela.',
      );
  }

  {
    const base: Base = {
      id: 'hreflang',
      category: 'indexing',
      title: 'Tags hreflang',
      severity: 'tip',
      weight: 2,
    };
    const tags = facts.hreflangs;
    if (tags.length === 0) {
      na(base, 'Sem tags hreflang (só importam em sites com vários idiomas).');
    } else {
      const problems: string[] = [];
      for (const t of tags) {
        const error = validateLang(t.lang);
        if (error) problems.push(error);
      }
      const hasDefault = tags.some((t) => t.lang.toLowerCase() === 'x-default');
      if (!hasDefault) problems.push('Falta a versão x-default.');
      if (problems.length) {
        fail(
          base,
          `${plural(tags.length, 'tag hreflang', 'tags hreflang')}, com problemas.`,
          'Use códigos de idioma válidos (pt-BR, en, es-MX) e inclua uma versão x-default para quem não se encaixa em nenhum idioma.',
          { items: list(problems), tool: 'gerador-de-hreflang' },
        );
      } else {
        pass(
          base,
          `${plural(tags.length, 'tag hreflang', 'tags hreflang')} com códigos válidos e x-default.`,
          { items: list(tags.map((t) => `${t.lang}: ${t.href}`)) },
        );
      }
    }
  }

  // Meta e social ----------------------------------------------------------

  const title = facts.titles[0] ?? '';
  {
    const base: Base = {
      id: 'title',
      category: 'meta',
      title: 'Título da página (<title>)',
      severity: 'critical',
      weight: 12,
    };
    if (title) pass(base, `Título: ${quote(title)}`);
    else
      fail(
        base,
        facts.titles.length
          ? 'O <title> está vazio.'
          : 'A página não tem <title>.',
        'Escreva um <title> único e descritivo, com o assunto principal no começo. É o texto azul do resultado no Google.',
      );
  }
  {
    const base: Base = {
      id: 'title-length',
      category: 'meta',
      title: `Tamanho do título (${TITLE_MIN} a ${TITLE_MAX} caracteres)`,
      severity: 'warning',
      weight: 5,
    };
    const len = [...title].length;
    if (!title) na(base, 'Sem título para medir.');
    else if (len < TITLE_MIN)
      fail(
        base,
        `O título tem ${len} caracteres, curto demais.`,
        `Use de ${TITLE_MIN} a ${TITLE_MAX} caracteres: aproveite para incluir o assunto e um diferencial.`,
      );
    else if (len > TITLE_MAX)
      fail(
        base,
        `O título tem ${len} caracteres e deve ser cortado no Google.`,
        `Encurte para até ${TITLE_MAX} caracteres, com o mais importante no começo.`,
      );
    else pass(base, `O título tem ${len} caracteres.`);
  }
  {
    const base: Base = {
      id: 'title-multiple',
      category: 'meta',
      title: 'Um só <title>',
      severity: 'warning',
      weight: 3,
    };
    if (facts.titles.length === 0) na(base, 'Sem título.');
    else if (facts.titles.length > 1)
      fail(
        base,
        `Há ${facts.titles.length} tags <title>. O navegador e o Google usam só a primeira.`,
        'Deixe só um <title> no <head>.',
        { items: list(facts.titles.map((t) => quote(t))) },
      );
    else pass(base, 'Só um <title>.');
  }

  const description = meta('description');
  {
    const base: Base = {
      id: 'description',
      category: 'meta',
      title: 'Meta description',
      severity: 'warning',
      weight: 8,
    };
    if (description) pass(base, `Descrição: ${quote(description)}`);
    else
      fail(
        base,
        hasMeta('description')
          ? 'A meta description está vazia.'
          : 'A página não tem <meta name="description">.',
        'Escreva um resumo atraente da página em <meta name="description" content="...">. Sem ela, o Google escolhe um trecho qualquer.',
        { tool: 'meta-descricoes-em-lote' },
      );
  }
  {
    const base: Base = {
      id: 'description-length',
      category: 'meta',
      title: `Tamanho da descrição (${DESCRIPTION_MIN} a ${DESCRIPTION_MAX} caracteres)`,
      severity: 'tip',
      weight: 3,
    };
    const len = [...description].length;
    if (!description) na(base, 'Sem descrição para medir.');
    else if (len < DESCRIPTION_MIN || len > DESCRIPTION_MAX)
      fail(
        base,
        `A descrição tem ${len} caracteres${len > DESCRIPTION_MAX ? ' e deve ser cortada no Google' : ', curta demais'}.`,
        `Ajuste para ${DESCRIPTION_MIN} a ${DESCRIPTION_MAX} caracteres.`,
        { tool: 'meta-descricoes-em-lote' },
      );
    else pass(base, `A descrição tem ${len} caracteres.`);
  }
  {
    const base: Base = {
      id: 'viewport',
      category: 'meta',
      title: 'Meta viewport (celular)',
      severity: 'warning',
      weight: 5,
    };
    if (hasMeta('viewport')) pass(base, `Viewport: ${quote(meta('viewport'))}`);
    else
      fail(
        base,
        'A página não tem <meta name="viewport">. No celular ela aparece como no computador, encolhida.',
        'Adicione <meta name="viewport" content="width=device-width, initial-scale=1">.',
      );
  }
  {
    const base: Base = {
      id: 'charset',
      category: 'meta',
      title: 'Codificação (<meta charset>)',
      severity: 'tip',
      weight: 1,
    };
    if (facts.charset) pass(base, 'Codificação declarada.');
    else
      fail(
        base,
        'A página não declara a codificação.',
        'Adicione <meta charset="utf-8"> logo no começo do <head>, para acentos não virarem símbolos estranhos.',
      );
  }
  {
    const base: Base = {
      id: 'favicon',
      category: 'meta',
      title: 'Favicon',
      severity: 'tip',
      weight: 1,
    };
    if (facts.favicon) pass(base, 'Favicon declarado.');
    else
      fail(
        base,
        'Nenhum <link rel="icon"> no HTML.',
        'Declare um favicon com <link rel="icon" href="/favicon.ico">. O Google mostra o ícone ao lado do resultado no celular.',
      );
  }
  {
    const base: Base = {
      id: 'open-graph',
      category: 'meta',
      title: 'Open Graph (prévia em redes sociais)',
      severity: 'tip',
      weight: 3,
    };
    const missing = ['og:title', 'og:description', 'og:image'].filter(
      (key) => !meta(key),
    );
    if (missing.length === 0)
      pass(base, 'og:title, og:description e og:image presentes.');
    else
      fail(
        base,
        `Faltam: ${missing.join(', ')}.`,
        'Adicione as metas Open Graph (<meta property="og:title" content="...">, og:description e og:image) para o link ficar bonito no WhatsApp, LinkedIn e Facebook.',
      );
  }
  {
    const base: Base = {
      id: 'twitter-card',
      category: 'meta',
      title: 'Twitter card',
      severity: 'tip',
      weight: 1,
    };
    if (meta('twitter:card'))
      pass(base, `twitter:card: ${quote(meta('twitter:card'))}`);
    else
      fail(
        base,
        'Não há <meta name="twitter:card">.',
        'Adicione <meta name="twitter:card" content="summary_large_image"> para a prévia no X (Twitter).',
      );
  }
  {
    const base: Base = {
      id: 'meta-keywords',
      category: 'meta',
      title: 'Meta keywords',
      severity: 'tip',
      weight: 0,
    };
    if (hasMeta('keywords'))
      fail(
        base,
        'A página usa <meta name="keywords">. O Google ignora essa tag desde 2009.',
        'Pode remover: ela não ajuda no Google e mostra suas palavras-chave para a concorrência.',
      );
    else pass(base, 'Sem meta keywords (o Google ignora essa tag).');
  }

  // Conteúdo ---------------------------------------------------------------

  const h1s = facts.headings.filter((h) => h.level === 1);
  {
    const base: Base = {
      id: 'h1',
      category: 'content',
      title: 'Um título principal (<h1>)',
      severity: 'warning',
      weight: 8,
    };
    if (h1s.length === 0)
      fail(
        base,
        'A página não tem <h1>.',
        'Use um <h1> com o assunto principal da página, normalmente parecido com o <title>.',
      );
    else if (h1s.length > 1)
      fail(
        base,
        `Há ${h1s.length} tags <h1>.`,
        'Deixe um só <h1> com o assunto principal e transforme os outros em <h2>.',
        {
          severity: 'tip',
          lost: base.weight / 2,
          items: list(h1s.map((h) => quote(h.text))),
        },
      );
    else pass(base, `H1: ${quote(h1s[0].text)}`);
  }
  {
    const base: Base = {
      id: 'headings-order',
      category: 'content',
      title: 'Hierarquia de títulos',
      severity: 'tip',
      weight: 2,
    };
    const jumps: string[] = [];
    for (let i = 1; i < facts.headings.length; i++) {
      const prev = facts.headings[i - 1];
      const cur = facts.headings[i];
      if (cur.level > prev.level + 1) {
        jumps.push(`H${prev.level} → H${cur.level} (${quote(cur.text)})`);
      }
    }
    if (facts.headings.length < 2)
      na(base, 'Poucos títulos para avaliar a hierarquia.');
    else if (jumps.length)
      fail(
        base,
        `A hierarquia pula níveis ${plural(jumps.length, 'vez', 'vezes')}.`,
        'Desça um nível por vez (H2, depois H3). Para mudar só o tamanho, use CSS em vez de trocar o nível.',
        { items: list(jumps) },
      );
    else
      pass(
        base,
        `${plural(facts.headings.length, 'título', 'títulos')} em ordem, sem pular níveis.`,
      );
  }

  const mainWords = words(facts.mainText);
  {
    const base: Base = {
      id: 'word-count',
      category: 'content',
      title: `Texto principal com ${MIN_WORDS}+ palavras`,
      severity: 'warning',
      weight: 6,
    };
    const n = mainWords.length;
    if (n >= MIN_WORDS)
      pass(base, `${plural(n, 'palavra', 'palavras')} no texto principal.`);
    else
      fail(
        base,
        `O texto principal tem ${plural(n, 'palavra', 'palavras')}.`,
        `Páginas com pouco texto costumam ter dificuldade para ranquear. Desenvolva o assunto (${MIN_WORDS} palavras ou mais), respondendo às dúvidas de quem busca.`,
        { tool: 'contador-de-palavras' },
      );
  }

  const keywordBase = (
    id: string,
    title_: string,
    severity: Severity,
    weight: number,
  ): Base => ({ id, category: 'content', title: title_, severity, weight });
  const has = (text: string) => !!kw && keywordRe(kw).test(normalize(text));
  const kwLabel = quote(keyword?.trim() ?? '');

  {
    const base = keywordBase(
      'keyword-title',
      'Palavra-chave no título',
      'warning',
      8,
    );
    if (!kw) na(base, 'Sem palavra-chave.');
    else if (has(title)) pass(base, `O título contém ${kwLabel}.`);
    else
      fail(
        base,
        `O título não contém ${kwLabel}.`,
        'Inclua a palavra-chave no <title>, de preferência no começo.',
      );
  }
  {
    const base = keywordBase('keyword-h1', 'Palavra-chave no H1', 'warning', 6);
    if (!kw) na(base, 'Sem palavra-chave.');
    else if (h1s.some((h) => has(h.text)))
      pass(base, `O H1 contém ${kwLabel}.`);
    else
      fail(
        base,
        h1s.length ? `O H1 não contém ${kwLabel}.` : 'Não há H1.',
        'Use a palavra-chave no <h1>, de forma natural.',
      );
  }
  {
    const base = keywordBase(
      'keyword-description',
      'Palavra-chave na descrição',
      'tip',
      3,
    );
    if (!kw) na(base, 'Sem palavra-chave.');
    else if (has(description)) pass(base, `A descrição contém ${kwLabel}.`);
    else
      fail(
        base,
        description
          ? `A descrição não contém ${kwLabel}.`
          : 'Não há meta description.',
        'Inclua a palavra-chave na meta description: o Google destaca em negrito os termos buscados.',
        { tool: 'meta-descricoes-em-lote' },
      );
  }
  {
    const base = keywordBase(
      'keyword-intro',
      'Palavra-chave nas 100 primeiras palavras',
      'tip',
      3,
    );
    if (!kw) na(base, 'Sem palavra-chave.');
    else if (has(mainWords.slice(0, 100).join(' ')))
      pass(base, `${kwLabel} aparece no começo do texto.`);
    else
      fail(
        base,
        `${kwLabel} não aparece nas 100 primeiras palavras do texto principal.`,
        'Mencione a palavra-chave logo no primeiro parágrafo.',
      );
  }
  {
    const base = keywordBase('keyword-url', 'Palavra-chave na URL', 'tip', 2);
    if (!kw) na(base, 'Sem palavra-chave.');
    else if (!pageUrl) na(base, 'Sem URL para verificar.');
    else {
      let raw = `${pageUrl.hostname}${pageUrl.pathname}`;
      try {
        raw = decodeURIComponent(raw);
      } catch {
        // mantém o caminho codificado
      }
      const path = normalize(raw);
      const parts = kw.split(' ');
      const variants = [parts.join('-'), parts.join('_'), parts.join('')];
      if (variants.some((v) => path.includes(v)))
        pass(base, `A URL contém ${kwLabel}.`);
      else
        fail(
          base,
          `A URL não contém ${kwLabel}.`,
          'Use a palavra-chave no endereço, com hífens no lugar dos espaços (ex.: /bolo-de-cenoura).',
          { tool: 'gerador-de-slug' },
        );
    }
  }
  {
    const base = keywordBase(
      'keyword-density',
      'Densidade da palavra-chave',
      'tip',
      0,
    );
    if (!kw) na(base, 'Sem palavra-chave.');
    else if (mainWords.length < 100)
      na(base, 'Texto curto demais para medir a densidade.');
    else {
      const matches =
        normalize(facts.mainText).match(keywordRe(kw, 'gu'))?.length ?? 0;
      const density = (matches * kw.split(' ').length) / mainWords.length;
      const pct = `${(density * 100).toFixed(1).replace('.', ',')}%`;
      const found = `${kwLabel} aparece ${plural(matches, 'vez', 'vezes')} (${pct} do texto).`;
      if (density > MAX_DENSITY)
        fail(
          base,
          found,
          'Repetir demais soa artificial e pode ser visto como spam. Use sinônimos e escreva para pessoas.',
          { tool: 'contador-de-palavras' },
        );
      else pass(base, found);
    }
  }

  // Links ------------------------------------------------------------------

  const siteHost =
    pageUrl?.hostname ??
    canonicalUrl?.hostname ??
    parsePageUrl(meta('og:url'))?.hostname;
  {
    let internal = 0;
    let external = 0;
    for (const link of facts.links) {
      const href = link.href;
      if (!href || href === '#' || /^(javascript|mailto|tel|data):/i.test(href))
        continue;
      if (isAbsolute(href) || href.startsWith('//')) {
        const host = parsePageUrl(
          href.startsWith('//') ? `https:${href}` : href,
        )?.hostname;
        if (host && siteHost && stripWww(host) === stripWww(siteHost))
          internal++;
        else external++;
      } else internal++;
    }
    const base: Base = {
      id: 'links-internal',
      category: 'links',
      title: 'Links internos',
      severity: 'tip',
      weight: 2,
    };
    const found = `${plural(internal, 'link interno', 'links internos')} e ${plural(external, 'externo', 'externos')}.${
      siteHost
        ? ''
        : ' Informe a URL para separar internos e externos com precisão.'
    }`;
    if (internal > 0) pass(base, found);
    else
      fail(
        base,
        found,
        'Aponte para outras páginas do próprio site com links no texto. Isso ajuda o Google a descobrir e entender o site.',
      );
  }
  {
    const base: Base = {
      id: 'links-name',
      category: 'links',
      title: 'Links com texto',
      severity: 'warning',
      weight: 4,
    };
    const empty = facts.links.filter((l) => !l.text);
    if (empty.length)
      fail(
        base,
        `${plural(empty.length, 'link não tem', 'links não têm')} texto, aria-label nem imagem com alt.`,
        'Dê um texto a cada link (ou aria-label, ou alt na imagem dentro dele). Buscadores e leitores de tela usam esse texto para saber para onde o link leva.',
        { items: list(empty.map((l) => l.href || '(href vazio)')) },
      );
    else if (facts.links.length === 0) na(base, 'Nenhum link na página.');
    else pass(base, 'Todos os links têm texto acessível.');
  }
  {
    const base: Base = {
      id: 'links-vague',
      category: 'links',
      title: 'Texto de link descritivo',
      severity: 'tip',
      weight: 2,
    };
    const vague = facts.links.filter((l) =>
      VAGUE.has(normalize(l.text).replace(/[.!:…»›>→\s]+$/u, '')),
    );
    if (vague.length)
      fail(
        base,
        `${plural(vague.length, 'link usa', 'links usam')} texto vago como "clique aqui" ou "saiba mais".`,
        'Troque por um texto que diga o destino, como "veja a tabela de preços".',
        { items: list(vague.map((l) => `${quote(l.text)} → ${l.href}`)) },
      );
    else if (facts.links.length === 0) na(base, 'Nenhum link na página.');
    else pass(base, 'Nenhum texto de link vago.');
  }
  {
    const base: Base = {
      id: 'links-href',
      category: 'links',
      title: 'Links com destino',
      severity: 'tip',
      weight: 2,
    };
    const bad = facts.links.filter(
      (l) => !l.href || l.href === '#' || /^javascript:/i.test(l.href),
    );
    if (bad.length)
      fail(
        base,
        `${plural(bad.length, 'link tem', 'links têm')} href vazio, "#" ou "javascript:".`,
        'Buscadores não seguem esses links. Use um endereço de verdade no href, ou um <button> se for uma ação.',
        {
          items: list(
            bad.map(
              (l) =>
                `${quote(l.text || '(sem texto)')} → ${l.href || '(vazio)'}`,
            ),
          ),
        },
      );
    else if (facts.links.length === 0) na(base, 'Nenhum link na página.');
    else pass(base, 'Todos os links têm um destino.');
  }
  {
    const base: Base = {
      id: 'links-nofollow',
      category: 'links',
      title: 'Links nofollow',
      severity: 'tip',
      weight: 0,
    };
    const nofollow = facts.links.filter((l) =>
      l.rel.split(/\s+/).includes('nofollow'),
    );
    if (nofollow.length)
      pass(
        base,
        `${plural(nofollow.length, 'link com', 'links com')} rel="nofollow" (só informativo).`,
        { items: list(nofollow.map((l) => l.href)) },
      );
    else pass(base, 'Nenhum link com nofollow.');
  }

  // Imagens ----------------------------------------------------------------

  {
    const base: Base = {
      id: 'images-alt',
      category: 'images',
      title: 'Imagens com texto alternativo (alt)',
      severity: 'warning',
      weight: 6,
    };
    const noAlt = facts.images.filter((i) => i.alt === null);
    const decorative = facts.images.filter((i) => i.alt === '');
    const items = [
      ...noAlt.map((i) => `sem alt: ${i.src || '(sem src)'}`),
      ...decorative.map((i) => `decorativa (alt=""): ${i.src || '(sem src)'}`),
    ];
    const decorativeNote = decorative.length
      ? ` ${plural(decorative.length, 'imagem marcada', 'imagens marcadas')} como decorativa (alt="").`
      : '';
    if (facts.images.length === 0) pass(base, 'Nenhuma imagem para verificar.');
    else if (noAlt.length)
      fail(
        base,
        `${plural(noAlt.length, 'imagem sem', 'imagens sem')} o atributo alt, de ${facts.images.length}.${decorativeNote}`,
        'Descreva cada imagem em alt="..." (o Google Imagens e os leitores de tela usam esse texto). Se a imagem for só enfeite, use alt="".',
        { items: list(items) },
      );
    else
      pass(
        base,
        `${plural(facts.images.length, 'imagem tem', 'imagens têm')} alt.${decorativeNote}`,
        items.length ? { items: list(items) } : {},
      );
  }
  {
    const base: Base = {
      id: 'images-size',
      category: 'images',
      title: 'Imagens com largura e altura',
      severity: 'tip',
      weight: 2,
    };
    const noSize = facts.images.filter((i) => !i.width || !i.height);
    if (facts.images.length === 0) pass(base, 'Nenhuma imagem para verificar.');
    else if (noSize.length)
      fail(
        base,
        `${plural(noSize.length, 'imagem sem', 'imagens sem')} width e height.`,
        'Informe width e height em cada <img>. Assim o navegador reserva o espaço e o layout não pula enquanto carrega (CLS).',
        { items: list(noSize.map((i) => i.src || '(sem src)')) },
      );
    else pass(base, 'Todas as imagens têm width e height.');
  }

  // Técnico ----------------------------------------------------------------

  {
    const base: Base = {
      id: 'json-ld',
      category: 'technical',
      title: 'Dados estruturados (JSON-LD)',
      severity: 'tip',
      weight: 3,
    };
    if (facts.jsonLd.length)
      pass(
        base,
        `${plural(facts.jsonLd.length, 'bloco', 'blocos')} de JSON-LD.`,
      );
    else
      fail(
        base,
        'Nenhum <script type="application/ld+json">.',
        'Descreva a página com schema.org em JSON-LD (Article, Product, Organization, FAQPage...). Isso habilita resultados enriquecidos no Google.',
      );
  }
  {
    const base: Base = {
      id: 'json-ld-valid',
      category: 'technical',
      title: 'JSON-LD válido',
      severity: 'warning',
      weight: 4,
    };
    const errors: string[] = [];
    const types: string[] = [];
    facts.jsonLd.forEach((raw, i) => {
      try {
        types.push(...jsonLdTypes(JSON.parse(raw)));
      } catch (error) {
        errors.push(`Bloco ${i + 1}: ${(error as Error).message}`);
      }
    });
    const typesText = types.length
      ? ` Tipos: ${[...new Set(types)].join(', ')}.`
      : '';
    if (facts.jsonLd.length === 0) na(base, 'Sem JSON-LD.');
    else if (errors.length)
      fail(
        base,
        `${plural(errors.length, 'bloco', 'blocos')} de JSON-LD com JSON inválido. O Google ignora o bloco inteiro.${typesText}`,
        'Corrija a sintaxe (vírgulas, aspas duplas, chaves). Cole o bloco no Validador de JSON para achar o erro.',
        { items: list(errors), tool: 'validador-de-json' },
      );
    else pass(base, `Todos os blocos são JSON válido.${typesText}`);
  }
  {
    const base: Base = {
      id: 'https',
      category: 'technical',
      title: 'HTTPS',
      severity: 'critical',
      weight: 10,
    };
    if (!pageUrl) na(base, 'Sem URL para verificar.');
    else if (pageUrl.protocol === 'https:') pass(base, 'A página usa HTTPS.');
    else
      fail(
        base,
        'A página é servida por http://, sem criptografia. O navegador mostra "Não seguro".',
        'Instale um certificado (Let’s Encrypt é gratuito), redirecione http para https com 301 e atualize canonical e links.',
      );
  }
  {
    const base: Base = {
      id: 'mixed-content',
      category: 'technical',
      title: 'Sem conteúdo misto',
      severity: 'warning',
      weight: 4,
    };
    const protocol = pageUrl?.protocol ?? canonicalUrl?.protocol;
    const insecure = facts.resources.filter((r) => /^http:\/\//i.test(r));
    if (protocol !== 'https:') na(base, 'Só se aplica a páginas em https.');
    else if (insecure.length)
      fail(
        base,
        `${plural(insecure.length, 'recurso carregado', 'recursos carregados')} por http:// numa página https.`,
        'Troque http:// por https:// nesses endereços. O navegador bloqueia ou marca a página como insegura.',
        { items: list([...new Set(insecure)]) },
      );
    else pass(base, 'Todos os recursos usam https ou endereços relativos.');
  }
  {
    const base: Base = {
      id: 'blocking-scripts',
      category: 'technical',
      title: 'Scripts que bloqueiam a renderização',
      severity: 'tip',
      weight: 2,
    };
    const blocking = facts.headScripts.filter(
      (s) => s.src && s.executable && !s.async && !s.defer && !s.module,
    );
    if (blocking.length)
      fail(
        base,
        `${plural(blocking.length, 'script', 'scripts')} no <head> sem async, defer ou type="module".`,
        'Adicione defer (ou async, se a ordem não importa) para a página aparecer antes de o script terminar de baixar.',
        { items: list(blocking.map((s) => s.src)) },
      );
    else pass(base, 'Nenhum script bloqueante no <head>.');
  }
  {
    const base: Base = {
      id: 'html-size',
      category: 'technical',
      title: 'Tamanho do HTML',
      severity: 'tip',
      weight: 2,
    };
    const kb = Math.round(facts.htmlBytes / 1024);
    if (facts.htmlBytes > MAX_HTML_BYTES)
      fail(
        base,
        `O HTML tem ${kb} KB.`,
        'Passe de 500 KB e o carregamento sofre. Tire CSS e JavaScript embutidos, SVGs enormes e dados que podem vir depois.',
      );
    else pass(base, `O HTML tem ${kb} KB.`);
  }
  {
    const base: Base = {
      id: 'clean-url',
      category: 'technical',
      title: 'URL limpa',
      severity: 'tip',
      weight: 2,
    };
    if (!pageUrl) na(base, 'Sem URL para verificar.');
    else {
      const problems: string[] = [];
      const href = pageUrl.href;
      if (href.length > MAX_URL_LENGTH)
        problems.push(
          `Tem ${href.length} caracteres (o ideal é até ${MAX_URL_LENGTH}).`,
        );
      if (/[A-Z]/.test(pageUrl.pathname))
        problems.push('Tem letras maiúsculas.');
      if (/_/.test(pageUrl.pathname))
        problems.push('Usa sublinhado (_) em vez de hífen.');
      if (/%20|\+/.test(pageUrl.pathname))
        problems.push('Tem espaços codificados.');
      if (pageUrl.search) problems.push('Tem parâmetros (?...).');
      if (problems.length)
        fail(
          base,
          `A URL pode ficar mais limpa: ${href}`,
          'Prefira endereços curtos, em minúsculas, com palavras separadas por hífen e sem parâmetros.',
          { items: problems, tool: 'gerador-de-slug' },
        );
      else pass(base, `URL curta e legível: ${href}`);
    }
  }

  return results;
}

/** Problemas primeiro por gravidade, depois pelos pontos perdidos. */
export function sortProblems(results: Result[]): Result[] {
  return results
    .filter((r) => r.status === 'fail')
    .sort(
      (a, b) =>
        SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] ||
        b.lost - a.lost,
    );
}
