import { bytesToBase64 } from '../_shared/a-base64';
import { md5 } from './md5';

export type Algorithm = 'MD5' | 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512';

export const ALGORITHMS: Algorithm[] = [
  'MD5',
  'SHA-1',
  'SHA-256',
  'SHA-384',
  'SHA-512',
];

const BLOCK: Record<Algorithm, number> = {
  MD5: 64,
  'SHA-1': 64,
  'SHA-256': 64,
  'SHA-384': 128,
  'SHA-512': 128,
};

export async function digest(
  algorithm: Algorithm,
  data: Uint8Array,
): Promise<Uint8Array> {
  if (algorithm === 'MD5') return md5(data);
  const buf = await crypto.subtle.digest(
    algorithm,
    data as Uint8Array<ArrayBuffer>,
  );
  return new Uint8Array(buf);
}

/** HMAC (RFC 2104) genérico, serve para MD5 e SHA-*. */
export async function hmac(
  algorithm: Algorithm,
  key: Uint8Array,
  data: Uint8Array,
): Promise<Uint8Array> {
  const block = BLOCK[algorithm];
  let k = key.length > block ? await digest(algorithm, key) : key;
  const padded = new Uint8Array(block);
  padded.set(k);
  k = padded;
  const inner = new Uint8Array(block + data.length);
  const outerKey = new Uint8Array(block);
  for (let i = 0; i < block; i++) {
    inner[i] = k[i] ^ 0x36;
    outerKey[i] = k[i] ^ 0x5c;
  }
  inner.set(data, block);
  const innerHash = await digest(algorithm, inner);
  const outer = new Uint8Array(block + innerHash.length);
  outer.set(outerKey);
  outer.set(innerHash, block);
  return digest(algorithm, outer);
}

export type Encoding = 'hex' | 'HEX' | 'base64';

export function encodeHash(bytes: Uint8Array, encoding: Encoding): string {
  if (encoding === 'base64') return bytesToBase64(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join(
    '',
  );
  return encoding === 'HEX' ? hex.toUpperCase() : hex;
}

export async function hashAll(
  data: Uint8Array,
  key: Uint8Array | null,
): Promise<Record<Algorithm, Uint8Array>> {
  const entries = await Promise.all(
    ALGORITHMS.map(
      async (a) =>
        [a, key ? await hmac(a, key, data) : await digest(a, data)] as const,
    ),
  );
  return Object.fromEntries(entries) as Record<Algorithm, Uint8Array>;
}
