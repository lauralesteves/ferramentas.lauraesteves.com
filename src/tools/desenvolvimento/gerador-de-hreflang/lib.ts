/** Geração e checagem de tags hreflang. */

export interface HreflangEntry {
  id: string;
  lang: string;
  url: string;
}

export const COMMON_LANGS: { code: string; label: string }[] = [
  { code: 'pt-BR', label: 'Português (Brasil)' },
  { code: 'pt-PT', label: 'Português (Portugal)' },
  { code: 'pt', label: 'Português (qualquer país)' },
  { code: 'en', label: 'Inglês (qualquer país)' },
  { code: 'en-US', label: 'Inglês (Estados Unidos)' },
  { code: 'en-GB', label: 'Inglês (Reino Unido)' },
  { code: 'es', label: 'Espanhol (qualquer país)' },
  { code: 'es-ES', label: 'Espanhol (Espanha)' },
  { code: 'es-MX', label: 'Espanhol (México)' },
  { code: 'es-AR', label: 'Espanhol (Argentina)' },
  { code: 'fr', label: 'Francês' },
  { code: 'de', label: 'Alemão' },
  { code: 'it', label: 'Italiano' },
  { code: 'ja', label: 'Japonês' },
  { code: 'zh-Hans', label: 'Chinês simplificado' },
  { code: 'zh-Hant', label: 'Chinês tradicional' },
  { code: 'x-default', label: 'Padrão (x-default)' },
];

/** Erros comuns de código de país. */
const REGION_FIXES: Record<string, string> = { UK: 'GB', EN: 'US' };

/** Normaliza a caixa: pt-br → pt-BR, zh-hant → zh-Hant. */
export function normalizeLang(code: string): string {
  const parts = code.trim().replace(/_/g, '-').split('-').filter(Boolean);
  if (!parts.length) return '';
  if (parts.join('-').toLowerCase() === 'x-default') return 'x-default';
  return parts
    .map((p, i) => {
      if (i === 0) return p.toLowerCase();
      if (p.length === 4) return p[0].toUpperCase() + p.slice(1).toLowerCase();
      return p.toUpperCase();
    })
    .join('-');
}

const LANG_RE = /^[a-z]{2,3}(?:-[A-Z][a-z]{3})?(?:-(?:[A-Z]{2}|\d{3}))?$/;

export function validateLang(code: string): string | null {
  const norm = normalizeLang(code);
  if (!norm) return 'Informe o código do idioma.';
  if (norm === 'x-default') return null;
  const region = norm.split('-').find((p, i) => i > 0 && /^[A-Z]{2}$/.test(p));
  if (region && REGION_FIXES[region]) {
    return `Código de país inválido "${region}". Use ${REGION_FIXES[region]}.`;
  }
  if (
    /^[A-Z]{2}$/i.test(code.trim()) &&
    ['BR', 'US', 'PT', 'MX', 'AR'].includes(code.trim().toUpperCase())
  ) {
    return `"${code.trim()}" é um país, não um idioma. Use, por exemplo, pt-BR.`;
  }
  if (!LANG_RE.test(norm))
    return `Código "${code.trim()}" fora do padrão (ex.: pt-BR, en, es-MX).`;
  return null;
}

export function validateUrl(url: string): string | null {
  const text = url.trim();
  if (!text) return 'Informe o endereço.';
  try {
    const u = new URL(text);
    if (!/^https?:$/.test(u.protocol)) return 'Use um endereço http ou https.';
    return null;
  } catch {
    return 'O endereço precisa ser completo, com https://.';
  }
}

export interface HreflangCheck {
  rowErrors: Record<string, string[]>;
  warnings: string[];
}

export function checkEntries(entries: HreflangEntry[]): HreflangCheck {
  const rowErrors: Record<string, string[]> = {};
  const warnings: string[] = [];
  const seen = new Map<string, number>();
  entries.forEach((e, i) => {
    const errs = [validateLang(e.lang), validateUrl(e.url)].filter(
      Boolean,
    ) as string[];
    const norm = normalizeLang(e.lang);
    if (norm && seen.has(norm)) {
      errs.push(
        `Idioma repetido (também na linha ${(seen.get(norm) as number) + 1}).`,
      );
    } else if (norm) seen.set(norm, i);
    if (errs.length) rowErrors[e.id] = errs;
  });
  const langs = entries.map((e) => normalizeLang(e.lang));
  if (!langs.includes('x-default')) {
    warnings.push(
      'Considere adicionar x-default: a página mostrada para quem não se encaixa em nenhum idioma.',
    );
  }
  const urls = entries.map((e) => e.url.trim()).filter(Boolean);
  if (new Set(urls).size < urls.length && !langs.includes('x-default')) {
    warnings.push(
      'Há endereços repetidos para idiomas diferentes. Confira se é isso mesmo.',
    );
  }
  for (const l of langs) {
    const base = l.split('-')[0];
    if (l.includes('-') && l !== 'x-default' && !langs.includes(base)) {
      // apenas uma dica para o primeiro caso
      warnings.push(
        `Não há versão genérica "${base}". Quem fala ${base} de outro país vai cair no x-default.`,
      );
      break;
    }
  }
  if (entries.length < 2) {
    warnings.push(
      'hreflang só faz sentido com pelo menos duas versões da página.',
    );
  }
  warnings.push(
    'Cada versão precisa ter o mesmo conjunto de tags, incluindo a referência a si mesma.',
  );
  return { rowErrors, warnings };
}

const escAttr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const escXml = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const valid = (entries: HreflangEntry[]) =>
  entries
    .filter((e) => !validateLang(e.lang) && !validateUrl(e.url))
    .map((e) => ({ lang: normalizeLang(e.lang), url: e.url.trim() }));

export function toHtml(entries: HreflangEntry[]): string {
  return valid(entries)
    .map(
      (e) =>
        `<link rel="alternate" hreflang="${e.lang}" href="${escAttr(e.url)}" />`,
    )
    .join('\n');
}

export function toHttpHeader(entries: HreflangEntry[]): string {
  const list = valid(entries);
  if (!list.length) return '';
  return `Link: ${list.map((e) => `<${e.url}>; rel="alternate"; hreflang="${e.lang}"`).join(', ')}`;
}

export function toSitemap(entries: HreflangEntry[]): string {
  const list = valid(entries);
  if (!list.length) return '';
  const alternates = list
    .map(
      (e) =>
        `    <xhtml:link rel="alternate" hreflang="${e.lang}" href="${escXml(e.url)}" />`,
    )
    .join('\n');
  const pages = list
    .filter(
      (e) =>
        e.lang !== 'x-default' ||
        !list.some((o) => o.lang !== 'x-default' && o.url === e.url),
    )
    .filter((e, i, arr) => arr.findIndex((o) => o.url === e.url) === i)
    .map(
      (e) =>
        `  <url>\n    <loc>${escXml(e.url)}</loc>\n${alternates}\n  </url>`,
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pages}
</urlset>
`;
}
