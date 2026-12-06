/** Endereços IPv4 e IPv6 como bigint, máscaras e blocos CIDR. */

export type IpVersion = 4 | 6;

export interface IpAddress {
  version: IpVersion;
  value: bigint;
}

export const bitsOf = (version: IpVersion): number =>
  version === 4 ? 32 : 128;

export function parseIpv4(input: string): bigint | null {
  const parts = input.trim().split('.');
  if (parts.length !== 4) return null;
  let value = 0n;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    if (part.length > 1 && part.startsWith('0')) return null;
    const n = Number(part);
    if (n > 255) return null;
    value = (value << 8n) | BigInt(n);
  }
  return value;
}

export function formatIpv4(value: bigint): string {
  return [24n, 16n, 8n, 0n].map((s) => String((value >> s) & 255n)).join('.');
}

export function parseIpv6(input: string): bigint | null {
  let text = input.trim().toLowerCase();
  if (text.startsWith('[') && text.endsWith(']')) text = text.slice(1, -1);
  if (!text || text.includes('%')) return null;
  // IPv4 embutido no fim (ex.: ::ffff:192.168.0.1)
  const lastColon = text.lastIndexOf(':');
  const tail = text.slice(lastColon + 1);
  if (tail.includes('.')) {
    const v4 = parseIpv4(tail);
    if (v4 === null || lastColon < 0) return null;
    const hi = (v4 >> 16n).toString(16);
    const lo = (v4 & 0xffffn).toString(16);
    text = `${text.slice(0, lastColon + 1)}${hi}:${lo}`;
  }
  const doubleParts = text.split('::');
  if (doubleParts.length > 2) return null;
  const parseGroups = (s: string): number[] | null => {
    if (s === '') return [];
    const groups = s.split(':');
    const out: number[] = [];
    for (const g of groups) {
      if (!/^[0-9a-f]{1,4}$/.test(g)) return null;
      out.push(Number.parseInt(g, 16));
    }
    return out;
  };
  const head = parseGroups(doubleParts[0]);
  if (head === null) return null;
  let groups: number[];
  if (doubleParts.length === 2) {
    const rest = parseGroups(doubleParts[1]);
    if (rest === null) return null;
    const missing = 8 - head.length - rest.length;
    if (missing < 1) return null;
    groups = [...head, ...new Array(missing).fill(0), ...rest];
  } else {
    groups = head;
  }
  if (groups.length !== 8) return null;
  return groups.reduce((acc, g) => (acc << 16n) | BigInt(g), 0n);
}

/** Forma comprimida conforme RFC 5952 (minúsculas, maior sequência de zeros vira ::). */
export function formatIpv6(value: bigint): string {
  const groups: number[] = [];
  for (let i = 7; i >= 0; i -= 1) {
    groups.push(Number((value >> BigInt(i * 16)) & 0xffffn));
  }
  let bestStart = -1;
  let bestLen = 0;
  for (let i = 0; i < 8; ) {
    if (groups[i] !== 0) {
      i += 1;
      continue;
    }
    let j = i;
    while (j < 8 && groups[j] === 0) j += 1;
    if (j - i > bestLen) {
      bestStart = i;
      bestLen = j - i;
    }
    i = j;
  }
  const hex = groups.map((g) => g.toString(16));
  if (bestLen < 2) return hex.join(':');
  const left = hex.slice(0, bestStart).join(':');
  const right = hex.slice(bestStart + bestLen).join(':');
  return `${left}::${right}`;
}

/** Forma expandida (8 grupos de 4 dígitos). */
export function expandIpv6(value: bigint): string {
  return value
    .toString(16)
    .padStart(32, '0')
    .match(/.{4}/g)
    ?.join(':') as string;
}

export function parseIp(input: string): IpAddress | null {
  const v4 = parseIpv4(input);
  if (v4 !== null) return { version: 4, value: v4 };
  const v6 = parseIpv6(input);
  if (v6 !== null) return { version: 6, value: v6 };
  return null;
}

export const formatIp = (value: bigint, version: IpVersion): string =>
  version === 4 ? formatIpv4(value) : formatIpv6(value);

export function maskFromPrefix(prefix: number, bits: number): bigint {
  const all = (1n << BigInt(bits)) - 1n;
  return (all << BigInt(bits - prefix)) & all;
}

/** Converte máscara decimal pontuada (255.255.255.0) em prefixo, ou null se não for contígua. */
export function prefixFromMask(mask: bigint, bits = 32): number | null {
  const all = (1n << BigInt(bits)) - 1n;
  for (let p = 0; p <= bits; p += 1) {
    if (maskFromPrefix(p, bits) === (mask & all)) return p;
  }
  return null;
}

export interface Cidr {
  version: IpVersion;
  /** Endereço digitado (pode não ser o da rede). */
  address: bigint;
  prefix: number;
  network: bigint;
  last: bigint;
  /** Total de endereços no bloco. */
  size: bigint;
}

export function makeCidr(
  version: IpVersion,
  address: bigint,
  prefix: number,
): Cidr {
  const bits = bitsOf(version);
  const mask = maskFromPrefix(prefix, bits);
  const network = address & mask;
  const size = 1n << BigInt(bits - prefix);
  return { version, address, prefix, network, last: network + size - 1n, size };
}

/**
 * Lê "10.0.0.0/8", "2001:db8::/32", "192.168.1.10 255.255.255.0" ou um IP
 * sozinho (vira /32 ou /128).
 */
export function parseCidr(input: string): Cidr | null {
  const text = input.trim();
  if (!text) return null;
  const [addrPart, prefixPart, ...extra] = text.split(/\s*\/\s*|\s+/);
  if (extra.length) return null;
  const ip = parseIp(addrPart);
  if (!ip) return null;
  const bits = bitsOf(ip.version);
  let prefix = bits;
  if (prefixPart !== undefined) {
    if (/^\d{1,3}$/.test(prefixPart)) {
      prefix = Number(prefixPart);
      if (prefix > bits) return null;
    } else if (ip.version === 4) {
      const mask = parseIpv4(prefixPart);
      if (mask === null) return null;
      const p = prefixFromMask(mask);
      if (p === null) return null;
      prefix = p;
    } else return null;
  }
  return makeCidr(ip.version, ip.value, prefix);
}

export const formatCidr = (c: {
  version: IpVersion;
  network: bigint;
  prefix: number;
}) => `${formatIp(c.network, c.version)}/${c.prefix}`;

/** Menor lista de blocos CIDR que cobre exatamente o intervalo [start, end]. */
export function rangeToCidrs(
  start: bigint,
  end: bigint,
  version: IpVersion,
  limit = 1000,
): { blocks: Cidr[]; truncated: boolean } {
  const bits = bitsOf(version);
  const blocks: Cidr[] = [];
  let current = start;
  while (current <= end) {
    if (blocks.length >= limit) return { blocks, truncated: true };
    // maior bloco alinhado em `current`
    let size = 0;
    while (size < bits && (current & ((1n << BigInt(size + 1)) - 1n)) === 0n) {
      size += 1;
    }
    // reduz até caber no intervalo
    while (size > 0 && current + (1n << BigInt(size)) - 1n > end) size -= 1;
    blocks.push(makeCidr(version, current, bits - size));
    current += 1n << BigInt(size);
  }
  return { blocks, truncated: false };
}

export function toBinary(value: bigint, bits: number, groupSize = 8): string {
  const raw = value.toString(2).padStart(bits, '0');
  const groups: string[] = [];
  for (let i = 0; i < raw.length; i += groupSize) {
    groups.push(raw.slice(i, i + groupSize));
  }
  return groups.join('.');
}

/** Formata um bigint grande em pt-BR (separador de milhar com ponto). */
export function formatBig(value: bigint): string {
  return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
