/** Codificação de URL e leitura de query strings. */

export type UrlScope = 'componente' | 'url';

export function encodeUrl(text: string, scope: UrlScope, spaceAsPlus = false) {
  const encoded = scope === 'url' ? encodeURI(text) : encodeURIComponent(text);
  return spaceAsPlus ? encoded.replace(/%20/g, '+') : encoded;
}

export class UrlDecodeError extends Error {}

/** Decodifica sequências %XX (e + como espaço, se pedido) com erro em português. */
export function decodeUrl(text: string, plusAsSpace = false): string {
  const source = plusAsSpace ? text.replace(/\+/g, ' ') : text;
  try {
    return decodeURIComponent(source);
  } catch {
    const bad = /%(?![0-9a-f]{2})/i.exec(source);
    throw new UrlDecodeError(
      bad
        ? `Sequência "%" incompleta na posição ${bad.index + 1}: depois de % vêm dois dígitos hexadecimais.`
        : 'As sequências %XX não formam um texto UTF-8 válido.',
    );
  }
}

export interface UrlParts {
  protocol: string;
  username: string;
  password: string;
  host: string;
  port: string;
  pathname: string;
  hash: string;
  params: [string, string][];
}

/** Desmonta uma URL completa. Retorna null se não der para interpretar. */
export function parseUrl(input: string): UrlParts | null {
  const text = input.trim();
  if (!text) return null;
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    try {
      url = new URL(`https://${text}`);
      if (!url.hostname.includes('.')) return null;
    } catch {
      return null;
    }
  }
  return {
    protocol: url.protocol.replace(/:$/, ''),
    username: decodeSafe(url.username),
    password: decodeSafe(url.password),
    host: url.hostname,
    port: url.port,
    pathname: decodeSafe(url.pathname),
    hash: decodeSafe(url.hash.replace(/^#/, '')),
    params: [...url.searchParams.entries()],
  };
}

const decodeSafe = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

/** Monta uma query string a partir de pares, ignorando chaves vazias. */
export const buildQuery = (pairs: [string, string][]): string =>
  pairs
    .filter(([k]) => k.trim() !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');
