/** Base64 sobre bytes, com UTF-8 correto e variante URL-safe. */

const CHUNK = 0x8000;

export function bytesToBase64(bytes: Uint8Array, urlSafe = false): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  const b64 = btoa(binary);
  return urlSafe
    ? b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
    : b64;
}

export class Base64Error extends Error {}

/**
 * Aceita Base64 padrão ou URL-safe, com ou sem `=` no fim e com quebras de
 * linha no meio. Lança Base64Error com mensagem em português se for inválido.
 */
export function base64ToBytes(input: string): Uint8Array {
  let clean = input.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
  const bad = /[^A-Za-z0-9+/=]/.exec(clean);
  if (bad) {
    throw new Base64Error(
      `Caractere inválido "${bad[0]}" na posição ${bad.index + 1}.`,
    );
  }
  if (/=[^=]/.test(clean)) {
    throw new Base64Error('O sinal "=" só pode aparecer no final.');
  }
  clean = clean.replace(/=+$/, '');
  if (clean.length % 4 === 1) {
    throw new Base64Error(
      'Tamanho inválido: sobra um caractere que não forma nenhum byte.',
    );
  }
  clean += '='.repeat((4 - (clean.length % 4)) % 4);
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export const encodeText = (text: string, urlSafe = false): string =>
  bytesToBase64(new TextEncoder().encode(text), urlSafe);

/** Decodifica para texto UTF-8. Retorna null se os bytes não forem UTF-8 válido. */
export function decodeToText(input: string): string | null {
  const bytes = base64ToBytes(input);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}
