/**
 * Minificador de HTML conservador: remove comentários e espaços sobrando sem
 * tocar no conteúdo de <pre>, <textarea>, <script> e <style>.
 */

export interface HtmlMinifyOptions {
  removeComments: boolean;
  collapseWhitespace: boolean;
  /** Remove também o espaço único entre tags inline (pode juntar palavras). */
  aggressiveWhitespace: boolean;
  collapseBooleanAttributes: boolean;
  removeRedundantAttributes: boolean;
  removeAttributeQuotes: boolean;
}

export const defaultOptions: HtmlMinifyOptions = {
  removeComments: true,
  collapseWhitespace: true,
  aggressiveWhitespace: false,
  collapseBooleanAttributes: true,
  removeRedundantAttributes: true,
  removeAttributeQuotes: false,
};

const RAW_TAGS = new Set(['script', 'style', 'pre', 'textarea']);

const BLOCK_TAGS = new Set(
  `html head body div p ul ol li table thead tbody tfoot tr td th caption colgroup col
  section article header footer nav main aside h1 h2 h3 h4 h5 h6 form fieldset legend
  title meta link script style base hr blockquote figure figcaption dl dt dd details
  summary option optgroup noscript template address canvas video audio source track
  iframe svg dialog menu picture`
    .split(/\s+/)
    .filter(Boolean),
);

const BOOLEAN_ATTRS = new Set(
  `allowfullscreen async autofocus autoplay checked controls default defer disabled
  formnovalidate hidden inert ismap itemscope loop multiple muted nomodule novalidate
  open playsinline readonly required reversed selected`
    .split(/\s+/)
    .filter(Boolean),
);

type Token =
  | { kind: 'text'; value: string }
  | { kind: 'raw'; value: string }
  | { kind: 'comment'; value: string }
  | { kind: 'tag'; value: string; name: string; closing: boolean };

/** Fim de uma tag começando em `start` (posição do '<'), respeitando aspas. */
function findTagEnd(html: string, start: number): number {
  let quote = '';
  for (let i = start + 1; i < html.length; i += 1) {
    const ch = html[i];
    if (quote) {
      if (ch === quote) quote = '';
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '>') return i;
  }
  return -1;
}

export function tokenize(html: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  let text = '';
  const flushText = () => {
    if (text) tokens.push({ kind: 'text', value: text });
    text = '';
  };
  while (i < html.length) {
    if (html.startsWith('<!--', i)) {
      const end = html.indexOf('-->', i + 4);
      const stop = end === -1 ? html.length : end + 3;
      flushText();
      tokens.push({ kind: 'comment', value: html.slice(i, stop) });
      i = stop;
      continue;
    }
    if (html[i] === '<' && /[a-zA-Z/!?]/.test(html[i + 1] ?? '')) {
      const end = findTagEnd(html, i);
      if (end === -1) {
        text += html.slice(i);
        break;
      }
      const raw = html.slice(i, end + 1);
      flushText();
      const match = /^<\/?\s*([a-zA-Z][\w:-]*)/.exec(raw);
      const name = match
        ? match[1].toLowerCase()
        : raw.slice(1, 9).toLowerCase();
      const closing = raw.startsWith('</');
      tokens.push({ kind: 'tag', value: raw, name, closing });
      i = end + 1;
      if (!closing && RAW_TAGS.has(name) && !raw.endsWith('/>')) {
        const closeRe = new RegExp(`</${name}\\s*>`, 'i');
        const rest = html.slice(i);
        const close = closeRe.exec(rest);
        const contentEnd = close ? close.index : rest.length;
        if (contentEnd > 0) {
          tokens.push({ kind: 'raw', value: rest.slice(0, contentEnd) });
        }
        i += contentEnd;
      }
      continue;
    }
    text += html[i];
    i += 1;
  }
  flushText();
  return tokens;
}

const ATTR_RE = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;

export function minifyTag(
  tag: string,
  name: string,
  options: HtmlMinifyOptions,
): string {
  if (tag.startsWith('</')) return `</${name}>`;
  if (/^<[!?]/.test(tag)) {
    return tag.replace(/\s+/g, ' ').replace(/^<!doctype/i, '<!DOCTYPE');
  }
  const selfClosing = /\/\s*>$/.test(tag);
  const head = /^<\s*([a-zA-Z][\w:-]*)/.exec(tag);
  if (!head) return tag;
  const body = tag.slice(
    head[0].length,
    selfClosing ? tag.lastIndexOf('/') : -1,
  );
  const parts: string[] = [head[1]];
  for (const m of body.matchAll(ATTR_RE)) {
    const attr = m[1];
    const lower = attr.toLowerCase();
    const hasValue =
      m[2] !== undefined || m[3] !== undefined || m[4] !== undefined;
    const value = m[2] ?? m[3] ?? m[4] ?? '';
    if (options.removeRedundantAttributes) {
      if (
        (name === 'script' &&
          lower === 'type' &&
          /^(text|application)\/javascript$/i.test(value)) ||
        (name === 'style' && lower === 'type' && /^text\/css$/i.test(value)) ||
        (name === 'link' && lower === 'type' && /^text\/css$/i.test(value)) ||
        (name === 'form' && lower === 'method' && /^get$/i.test(value)) ||
        (name === 'input' && lower === 'type' && /^text$/i.test(value)) ||
        (name === 'script' && lower === 'language')
      ) {
        continue;
      }
    }
    if (!hasValue) {
      parts.push(attr);
      continue;
    }
    if (options.collapseBooleanAttributes && BOOLEAN_ATTRS.has(lower)) {
      parts.push(attr);
      continue;
    }
    if (
      options.removeAttributeQuotes &&
      /^[^\s"'=<>`]+$/.test(value) &&
      !value.endsWith('/')
    ) {
      parts.push(`${attr}=${value}`);
    } else if (m[3] !== undefined) {
      parts.push(`${attr}='${value}'`);
    } else {
      parts.push(`${attr}="${value}"`);
    }
  }
  return `<${parts.join(' ')}${selfClosing ? '/' : ''}>`;
}

const isConditional = (comment: string) =>
  /^<!--\[if|^<!--<!\[endif\]|^<!--\s*\[endif/.test(comment) ||
  /^<!--\s*(?:htmlmin:ignore|!)/.test(comment);

const isBlock = (t: Token | undefined) =>
  !t || (t.kind === 'tag' && (BLOCK_TAGS.has(t.name) || /^[!?]/.test(t.name)));

export function minifyHtml(html: string, options: HtmlMinifyOptions): string {
  let tokens = tokenize(html);
  if (options.removeComments) {
    tokens = tokens.filter(
      (t) => t.kind !== 'comment' || isConditional(t.value),
    );
  }
  // junta textos que ficaram vizinhos depois de remover comentários
  const merged: Token[] = [];
  for (const t of tokens) {
    const last = merged[merged.length - 1];
    if (t.kind === 'text' && last?.kind === 'text') last.value += t.value;
    else merged.push({ ...t });
  }

  // pilha simples para saber se estamos dentro de <pre>/<textarea>
  let preDepth = 0;
  const out: string[] = [];
  merged.forEach((t, idx) => {
    if (t.kind === 'tag') {
      if (t.name === 'pre' || t.name === 'textarea') {
        preDepth += t.closing ? -1 : 1;
        if (preDepth < 0) preDepth = 0;
      }
      out.push(minifyTag(t.value, t.name, options));
      return;
    }
    if (t.kind !== 'text' || !options.collapseWhitespace || preDepth > 0) {
      out.push(t.value);
      return;
    }
    let value = t.value.replace(/[ \t\n\r\f]+/g, ' ');
    const prev = merged[idx - 1];
    const next = merged[idx + 1];
    if (isBlock(prev) || options.aggressiveWhitespace)
      value = value.replace(/^ /, '');
    if (isBlock(next) || options.aggressiveWhitespace)
      value = value.replace(/ $/, '');
    out.push(value);
  });
  return out.join('').trim();
}
