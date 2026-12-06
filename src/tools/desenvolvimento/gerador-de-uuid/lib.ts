/** UUID v4 (aleatório) e v7 (ordenável por tempo), RFC 9562. */

export type RandomFill = (bytes: Uint8Array<ArrayBuffer>) => unknown;

const defaultFill: RandomFill = (bytes) => crypto.getRandomValues(bytes);

const hex = (bytes: Uint8Array) =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

export const formatUuid = (bytes: Uint8Array): string => {
  const h = hex(bytes);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
};

export function uuidV4(fill: RandomFill = defaultFill): string {
  const b = new Uint8Array(16);
  fill(b);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  return formatUuid(b);
}

/**
 * Gera `count` UUIDs v7. Dentro do mesmo milissegundo, os 12 bits de
 * `rand_a` funcionam como contador, então o lote sai em ordem crescente.
 */
export function uuidV7Batch(
  count: number,
  now: () => number = Date.now,
  fill: RandomFill = defaultFill,
): string[] {
  const out: string[] = [];
  let lastMs = -1;
  let counter = 0;
  for (let n = 0; n < count; n++) {
    let ms = now();
    const b = new Uint8Array(16);
    fill(b);
    if (ms <= lastMs) {
      ms = lastMs;
      counter += 1;
      if (counter > 0xfff) {
        ms += 1;
        counter = 0;
      }
    } else {
      counter = ((b[6] << 8) | b[7]) & 0x7ff; // começa na metade de baixo
    }
    lastMs = ms;
    let t = ms;
    for (let i = 5; i >= 0; i--) {
      b[i] = t % 256;
      t = Math.floor(t / 256);
    }
    b[6] = 0x70 | ((counter >> 8) & 0x0f);
    b[7] = counter & 0xff;
    b[8] = (b[8] & 0x3f) | 0x80;
    out.push(formatUuid(b));
  }
  return out;
}

export interface UuidStyle {
  upper: boolean;
  hyphens: boolean;
  braces: boolean;
}

export const styleUuid = (uuid: string, style: UuidStyle): string => {
  let s = style.hyphens ? uuid : uuid.replace(/-/g, '');
  if (style.upper) s = s.toUpperCase();
  return style.braces ? `{${s}}` : s;
};

export interface UuidInfo {
  canonical: string;
  version: number;
  variant: string;
  /** Data embutida (v1, v6, v7). */
  date?: Date;
  nil?: boolean;
  max?: boolean;
}

/** Lê um UUID colado (com ou sem hífens/chaves) e descreve versão e data. */
export function inspectUuid(input: string): UuidInfo | null {
  const h = input
    .trim()
    .replace(/^urn:uuid:/i, '')
    .replace(/[{}-]/g, '')
    .toLowerCase();
  if (!/^[0-9a-f]{32}$/.test(h)) return null;
  const canonical = `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  if (/^0+$/.test(h)) return { canonical, version: 0, variant: '—', nil: true };
  if (/^f+$/.test(h))
    return { canonical, version: 15, variant: '—', max: true };
  const version = Number.parseInt(h[12], 16);
  const v = Number.parseInt(h[16], 16);
  const variant =
    v < 8
      ? 'NCS (legado)'
      : v < 12
        ? 'RFC 9562'
        : v < 14
          ? 'Microsoft (legado)'
          : 'Reservada';
  const info: UuidInfo = { canonical, version, variant };
  if (version === 7) {
    info.date = new Date(Number.parseInt(h.slice(0, 12), 16));
  } else if (version === 1 || version === 6) {
    const timeHex =
      version === 1
        ? h.slice(13, 16) + h.slice(8, 12) + h.slice(0, 8)
        : h.slice(0, 12) + h.slice(13, 16);
    // Intervalos de 100 ns desde 15/10/1582.
    const ticks = BigInt(`0x${timeHex}`);
    const ms = Number(ticks / 10000n) - 12219292800000;
    info.date = new Date(ms);
  }
  return info;
}
