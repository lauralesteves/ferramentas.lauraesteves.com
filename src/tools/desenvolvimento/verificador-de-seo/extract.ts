/**
 * HTML (string) -> PageFacts. Usa DOMParser, então só roda no navegador.
 *
 * O documento devolvido pelo DOMParser é inerte: scripts não rodam e imagens
 * não carregam. Nada daqui vai para o DOM da página.
 */

export interface LinkFact {
  href: string;
  /** Nome acessível: texto, aria-label, title ou alt das imagens de dentro. */
  text: string;
  rel: string;
}

export interface ImageFact {
  src: string;
  /** `null` quando não tem o atributo `alt`. */
  alt: string | null;
  width: boolean;
  height: boolean;
}

export interface ScriptFact {
  src: string;
  async: boolean;
  defer: boolean;
  module: boolean;
  /** Tipo que não é JavaScript (JSON-LD, template etc.) não bloqueia. */
  executable: boolean;
}

export interface PageFacts {
  /** Tamanho do HTML em bytes (UTF-8). */
  htmlBytes: number;
  lang: string;
  charset: boolean;
  titles: string[];
  /** Metas com `name`, `property` ou `http-equiv`, chave em minúsculas. */
  metas: { key: string; content: string }[];
  canonicals: string[];
  hreflangs: { lang: string; href: string }[];
  favicon: boolean;
  headings: { level: number; text: string }[];
  /** Texto principal: `main`/`article` ou `body` sem nav, header e footer. */
  mainText: string;
  /** Todo o texto visível do `body` (para o aviso de SPA). */
  bodyText: string;
  links: LinkFact[];
  images: ImageFact[];
  headScripts: ScriptFact[];
  scriptCount: number;
  /** Conteúdo bruto de cada `<script type="application/ld+json">`. */
  jsonLd: string[];
  /** URLs de recursos carregados pela página (src, srcset, link href). */
  resources: string[];
}

const clean = (text: string | null | undefined) =>
  (text ?? '').replace(/\s+/g, ' ').trim();

/** Junta os nós de texto com espaço, para `<p>a</p><p>b</p>` virar "a b". */
function textOf(root: Node | null): string {
  if (!root) return '';
  const doc = root.ownerDocument ?? (root as Document);
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const parts: string[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const value = node.nodeValue;
    if (value?.trim()) parts.push(value);
  }
  return clean(parts.join(' '));
}

const NOISE = 'script, style, noscript, template, svg, iframe';

function accessibleName(el: Element): string {
  const label = clean(el.getAttribute('aria-label'));
  if (label) return label;
  const copy = el.cloneNode(true) as Element;
  for (const n of copy.querySelectorAll(NOISE)) n.remove();
  const text = textOf(copy);
  if (text) return text;
  const alts = [...el.querySelectorAll('img[alt]')]
    .map((img) => clean(img.getAttribute('alt')))
    .filter(Boolean);
  if (alts.length) return alts.join(' ');
  return clean(el.getAttribute('title'));
}

const JS_TYPES = new Set([
  '',
  'text/javascript',
  'application/javascript',
  'module',
  'text/ecmascript',
  'application/ecmascript',
]);

export function extractFacts(html: string): PageFacts {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const head = doc.head;
  const body = doc.body;

  const metas = [...doc.querySelectorAll('meta')]
    .map((m) => ({
      key: (
        m.getAttribute('name') ??
        m.getAttribute('property') ??
        m.getAttribute('http-equiv') ??
        ''
      )
        .trim()
        .toLowerCase(),
      content: clean(m.getAttribute('content')),
    }))
    .filter((m) => m.key);

  const charset =
    !!doc.querySelector('meta[charset]') ||
    [...doc.querySelectorAll('meta[http-equiv]')].some(
      (m) =>
        m.getAttribute('http-equiv')?.toLowerCase() === 'content-type' &&
        /charset=/i.test(m.getAttribute('content') ?? ''),
    );

  const relHas = (el: Element, value: string) =>
    (el.getAttribute('rel') ?? '').toLowerCase().split(/\s+/).includes(value);

  const linkEls = [...doc.querySelectorAll('link[rel]')];

  const mainRoots = doc.querySelectorAll('main');
  const articles = doc.querySelectorAll('article');
  let mainText: string;
  if (mainRoots.length || articles.length) {
    const roots = mainRoots.length ? [...mainRoots] : [...articles];
    mainText = roots
      .map((root) => {
        const copy = root.cloneNode(true) as Element;
        for (const n of copy.querySelectorAll(NOISE)) n.remove();
        return textOf(copy);
      })
      .join(' ');
  } else if (body) {
    const copy = body.cloneNode(true) as Element;
    for (const n of copy.querySelectorAll(`${NOISE}, nav, header, footer`)) {
      n.remove();
    }
    mainText = textOf(copy);
  } else {
    mainText = '';
  }

  let bodyText = '';
  if (body) {
    const copy = body.cloneNode(true) as Element;
    for (const n of copy.querySelectorAll(NOISE)) n.remove();
    bodyText = textOf(copy);
  }

  const scripts = [...doc.querySelectorAll('script')];
  const scriptFact = (s: Element): ScriptFact => {
    const type = (s.getAttribute('type') ?? '').trim().toLowerCase();
    return {
      src: s.getAttribute('src') ?? '',
      async: s.hasAttribute('async'),
      defer: s.hasAttribute('defer'),
      module: type === 'module',
      executable: JS_TYPES.has(type),
    };
  };

  const resources: string[] = [];
  for (const el of doc.querySelectorAll('[src]')) {
    resources.push(el.getAttribute('src') ?? '');
  }
  for (const el of doc.querySelectorAll('[srcset]')) {
    for (const part of (el.getAttribute('srcset') ?? '').split(',')) {
      const url = part.trim().split(/\s+/)[0];
      if (url) resources.push(url);
    }
  }
  for (const el of linkEls) {
    if (
      relHas(el, 'stylesheet') ||
      relHas(el, 'icon') ||
      relHas(el, 'preload') ||
      relHas(el, 'manifest')
    ) {
      resources.push(el.getAttribute('href') ?? '');
    }
  }

  return {
    htmlBytes: new TextEncoder().encode(html).length,
    lang: clean(doc.documentElement.getAttribute('lang')),
    charset,
    titles: [...doc.querySelectorAll('title')]
      .filter((t) => !t.closest('svg'))
      .map((t) => clean(t.textContent)),
    metas,
    canonicals: linkEls
      .filter((l) => relHas(l, 'canonical'))
      .map((l) => clean(l.getAttribute('href'))),
    hreflangs: linkEls
      .filter((l) => relHas(l, 'alternate') && l.hasAttribute('hreflang'))
      .map((l) => ({
        lang: clean(l.getAttribute('hreflang')),
        href: clean(l.getAttribute('href')),
      })),
    favicon: linkEls.some((l) => relHas(l, 'icon')),
    headings: [...doc.querySelectorAll('h1, h2, h3, h4, h5, h6')].map((h) => ({
      level: Number(h.tagName[1]),
      text: accessibleName(h),
    })),
    mainText,
    bodyText,
    links: [...doc.querySelectorAll('a[href]')].map((a) => ({
      href: (a.getAttribute('href') ?? '').trim(),
      text: accessibleName(a),
      rel: (a.getAttribute('rel') ?? '').toLowerCase(),
    })),
    images: [...doc.querySelectorAll('img')].map((img) => ({
      src: img.getAttribute('src') ?? '',
      alt: img.hasAttribute('alt') ? clean(img.getAttribute('alt')) : null,
      width: img.hasAttribute('width'),
      height: img.hasAttribute('height'),
    })),
    headScripts: head
      ? [...head.querySelectorAll('script')].map(scriptFact)
      : [],
    scriptCount: scripts.filter((s) => scriptFact(s).executable).length,
    jsonLd: scripts
      .filter(
        (s) =>
          (s.getAttribute('type') ?? '').trim().toLowerCase() ===
          'application/ld+json',
      )
      .map((s) => s.textContent ?? ''),
    resources: resources.map((r) => r.trim()).filter(Boolean),
  };
}
