/** Escapar e desescapar entidades HTML. */

// Nomes das entidades de U+00A0 a U+00FF (Latin-1), na ordem.
const LATIN1 =
  'nbsp iexcl cent pound curren yen brvbar sect uml copy ordf laquo not shy reg macr deg plusmn sup2 sup3 acute micro para middot cedil sup1 ordm raquo frac14 frac12 frac34 iquest Agrave Aacute Acirc Atilde Auml Aring AElig Ccedil Egrave Eacute Ecirc Euml Igrave Iacute Icirc Iuml ETH Ntilde Ograve Oacute Ocirc Otilde Ouml times Oslash Ugrave Uacute Ucirc Uuml Yacute THORN szlig agrave aacute acirc atilde auml aring aelig ccedil egrave eacute ecirc euml igrave iacute icirc iuml eth ntilde ograve oacute ocirc otilde ouml divide oslash ugrave uacute ucirc uuml yacute thorn yuml'.split(
    ' ',
  );

const EXTRA: Record<string, number> = {
  amp: 38,
  lt: 60,
  gt: 62,
  quot: 34,
  apos: 39,
  OElig: 338,
  oelig: 339,
  Scaron: 352,
  scaron: 353,
  Yuml: 376,
  fnof: 402,
  circ: 710,
  tilde: 732,
  ensp: 8194,
  emsp: 8195,
  thinsp: 8201,
  zwnj: 8204,
  zwj: 8205,
  ndash: 8211,
  mdash: 8212,
  lsquo: 8216,
  rsquo: 8217,
  sbquo: 8218,
  ldquo: 8220,
  rdquo: 8221,
  bdquo: 8222,
  dagger: 8224,
  Dagger: 8225,
  bull: 8226,
  hellip: 8230,
  permil: 8240,
  prime: 8242,
  Prime: 8243,
  lsaquo: 8249,
  rsaquo: 8250,
  euro: 8364,
  trade: 8482,
  larr: 8592,
  uarr: 8593,
  rarr: 8594,
  darr: 8595,
  harr: 8596,
  rArr: 8658,
  hArr: 8660,
  minus: 8722,
  infin: 8734,
  ne: 8800,
  le: 8804,
  ge: 8805,
  asymp: 8776,
  sum: 8721,
  radic: 8730,
  alpha: 945,
  beta: 946,
  gamma: 947,
  delta: 948,
  pi: 960,
  sigma: 963,
  omega: 969,
  Delta: 916,
  Omega: 937,
  hearts: 9829,
  check: 10003,
};

export const NAMED: Record<string, number> = { ...EXTRA };
LATIN1.forEach((name, i) => {
  NAMED[name] = 0xa0 + i;
});

const BY_CODE = new Map<number, string>();
for (const [name, code] of Object.entries(NAMED)) {
  if (!BY_CODE.has(code)) BY_CODE.set(code, name);
}

export type EncodeScope = 'essenciais' | 'nao-ascii' | 'tudo';
export type EntityStyle = 'nome' | 'decimal' | 'hex';

export interface EncodeOptions {
  scope: EncodeScope;
  style: EntityStyle;
}

const ESSENTIAL: Record<string, string> = {
  '&': 'amp',
  '<': 'lt',
  '>': 'gt',
  '"': 'quot',
  "'": '',
};

function entity(code: number, style: EntityStyle): string {
  if (style === 'nome') {
    const name = BY_CODE.get(code);
    if (name) return `&${name};`;
  }
  return style === 'hex'
    ? `&#x${code.toString(16).toUpperCase()};`
    : `&#${code};`;
}

export function encodeHtml(text: string, options: EncodeOptions): string {
  let out = '';
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (ch in ESSENTIAL) {
      const name = ESSENTIAL[ch];
      out +=
        options.style === 'nome' && name
          ? `&${name};`
          : entity(code, options.style === 'nome' ? 'decimal' : options.style);
    } else if (
      (options.scope === 'nao-ascii' && code > 126) ||
      (options.scope === 'tudo' && (code > 126 || /[^A-Za-z0-9\s]/.test(ch)))
    ) {
      out += entity(code, options.style);
    } else {
      out += ch;
    }
  }
  return out;
}

/** Desescapa entidades nomeadas conhecidas e numéricas; o resto fica como está. */
export function decodeHtml(text: string): string {
  return text.replace(
    /&(#[0-9]+|#[xX][0-9a-fA-F]+|[A-Za-z][A-Za-z0-9]*);/g,
    (match, body: string) => {
      let code: number | undefined;
      if (body[0] === '#') {
        code =
          body[1] === 'x' || body[1] === 'X'
            ? Number.parseInt(body.slice(2), 16)
            : Number.parseInt(body.slice(1), 10);
        if (code === 0 || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff))
          return '�';
      } else {
        code = NAMED[body];
      }
      return code === undefined ? match : String.fromCodePoint(code);
    },
  );
}

/** Remove as tags e devolve só o texto (sem interpretar scripts). */
export function stripTags(html: string): string {
  return decodeHtml(
    html
      .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, '\n')
      .replace(/<[^>]+>/g, ''),
  )
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
