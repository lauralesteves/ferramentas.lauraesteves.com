/**
 * Formatação de XML por tokens: o texto de cada tag é mantido como foi
 * escrito (ordem, aspas e valores dos atributos), só a indentação muda.
 * A validação de verdade fica com o DOMParser do navegador.
 */

export type XmlTokenType =
  | 'decl'
  | 'comment'
  | 'cdata'
  | 'doctype'
  | 'open'
  | 'close'
  | 'self'
  | 'text';

export interface XmlToken {
  type: XmlTokenType;
  value: string;
}

/** Acha o `>` que fecha a tag, ignorando os que estão dentro de aspas. */
function tagEnd(src: string, from: number): number {
  let quote = '';
  for (let i = from; i < src.length; i++) {
    const c = src[i];
    if (quote) {
      if (c === quote) quote = '';
    } else if (c === '"' || c === "'") {
      quote = c;
    } else if (c === '>') {
      return i;
    }
  }
  return -1;
}

function doctypeEnd(src: string, from: number): number {
  let depth = 0;
  for (let i = from; i < src.length; i++) {
    const c = src[i];
    if (c === '[') depth += 1;
    else if (c === ']') depth -= 1;
    else if (c === '>' && depth <= 0) return i;
  }
  return -1;
}

export function tokenizeXml(src: string): XmlToken[] {
  const tokens: XmlToken[] = [];
  let i = 0;
  const take = (type: XmlTokenType, end: number, closeLen: number) => {
    const stop = end < 0 ? src.length : end + closeLen;
    tokens.push({ type, value: src.slice(i, stop) });
    i = stop;
  };
  while (i < src.length) {
    if (src[i] !== '<') {
      const next = src.indexOf('<', i);
      const stop = next < 0 ? src.length : next;
      tokens.push({ type: 'text', value: src.slice(i, stop) });
      i = stop;
    } else if (src.startsWith('<!--', i)) {
      take('comment', src.indexOf('-->', i + 4), 3);
    } else if (src.startsWith('<![CDATA[', i)) {
      take('cdata', src.indexOf(']]>', i + 9), 3);
    } else if (src.startsWith('<?', i)) {
      take('decl', src.indexOf('?>', i + 2), 2);
    } else if (/^<!doctype/i.test(src.slice(i, i + 9))) {
      take('doctype', doctypeEnd(src, i), 1);
    } else if (src[i + 1] === '/') {
      take('close', tagEnd(src, i), 1);
    } else {
      const end = tagEnd(src, i);
      const raw = src.slice(i, end < 0 ? src.length : end + 1);
      take(/\/\s*>$/.test(raw) ? 'self' : 'open', end, 1);
    }
  }
  return tokens;
}

export interface XmlFormatOptions {
  indent: string;
  /** Remove espaços entre tags e devolve tudo numa linha. */
  minify?: boolean;
}

/** Junta quebras de linha internas da tag num espaço, sem mexer nos valores. */
const tidyTag = (tag: string): string => {
  let out = '';
  let quote = '';
  for (const c of tag) {
    if (quote) {
      out += c;
      if (c === quote) quote = '';
    } else if (c === '"' || c === "'") {
      quote = c;
      out += c;
    } else if (/\s/.test(c)) {
      if (!out.endsWith(' ')) out += ' ';
    } else {
      out += c;
    }
  }
  return out.replace(/ (\/?>)$/, '$1').replace(/ \/>$/, '/>');
};

export function formatXml(src: string, options: XmlFormatOptions): string {
  const tokens = tokenizeXml(src.trim()).filter(
    (t) => t.type !== 'text' || t.value.trim() !== '',
  );
  if (options.minify) {
    return tokens
      .map((t) => {
        if (t.type === 'text') return t.value.trim();
        if (t.type === 'open' || t.type === 'self' || t.type === 'close')
          return tidyTag(t.value);
        return t.value;
      })
      .join('');
  }

  const lines: string[] = [];
  let depth = 0;
  const pad = () => options.indent.repeat(Math.max(depth, 0));
  for (let k = 0; k < tokens.length; k++) {
    const t = tokens[k];
    if (t.type === 'open') {
      const text = tokens[k + 1];
      const close = tokens[k + 2];
      // <a>texto</a> fica numa linha só.
      if (text?.type === 'text' && close?.type === 'close') {
        lines.push(
          `${pad()}${tidyTag(t.value)}${text.value.trim()}${tidyTag(close.value)}`,
        );
        k += 2;
        continue;
      }
      if (text?.type === 'close') {
        lines.push(`${pad()}${tidyTag(t.value)}${tidyTag(text.value)}`);
        k += 1;
        continue;
      }
      lines.push(pad() + tidyTag(t.value));
      depth += 1;
    } else if (t.type === 'close') {
      depth -= 1;
      lines.push(pad() + tidyTag(t.value));
    } else if (t.type === 'self') {
      lines.push(pad() + tidyTag(t.value));
    } else if (t.type === 'text') {
      for (const line of t.value.trim().split(/\r?\n/)) {
        if (line.trim()) lines.push(pad() + line.trim());
      }
    } else if (t.type === 'comment' || t.type === 'cdata') {
      const [first, ...rest] = t.value.split(/\r?\n/);
      lines.push(pad() + first);
      for (const line of rest) lines.push(line);
    } else {
      lines.push(pad() + t.value);
    }
  }
  return lines.join('\n');
}

export interface XmlParseError {
  message: string;
  line?: number;
  column?: number;
}

/**
 * Extrai a mensagem e a posição do `<parsererror>` que o DOMParser devolve.
 * Chrome/Safari: "error on line 3 at column 5: ..."; Firefox: "Line Number 3, Column 5".
 */
export function readParserError(raw: string): XmlParseError {
  const text = raw.replace(/\s+/g, ' ').trim();
  const chrome =
    /line (\d+) at column (\d+):\s*(.*?)(?: Below is a rendering.*)?$/i.exec(
      text,
    );
  if (chrome) {
    return {
      line: Number(chrome[1]),
      column: Number(chrome[2]),
      message: chrome[3].trim(),
    };
  }
  const firefox =
    /^(?:XML Parsing Error:\s*)?(.*?)\s*Location:.*?Line Number (\d+), Column (\d+)/i.exec(
      text,
    );
  if (firefox) {
    return {
      message: firefox[1].trim(),
      line: Number(firefox[2]),
      column: Number(firefox[3]),
    };
  }
  return {
    message: text.replace(/^This page contains the following errors:\s*/i, ''),
  };
}

/** Valida com o DOMParser (só no navegador). */
export function validateXml(src: string): XmlParseError | null {
  if (typeof DOMParser === 'undefined') return null;
  const doc = new DOMParser().parseFromString(src, 'application/xml');
  const error = doc.getElementsByTagName('parsererror')[0];
  return error ? readParserError(error.textContent ?? '') : null;
}
