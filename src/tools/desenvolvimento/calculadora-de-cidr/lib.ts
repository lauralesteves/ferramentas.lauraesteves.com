import {
  type Cidr,
  expandIpv6,
  formatBig,
  formatCidr,
  formatIp,
  formatIpv4,
  maskFromPrefix,
  parseCidr,
  parseIp,
  rangeToCidrs,
} from '../_shared/b-ip';

export interface CidrRange {
  cidr: string;
  version: 4 | 6;
  prefix: number;
  first: string;
  last: string;
  /** Total de endereços formatado em pt-BR. */
  total: string;
  /** Só IPv4: máscara e wildcard. */
  mask?: string;
  wildcard?: string;
  /** Endereço digitado não é o início do bloco. */
  notAligned: boolean;
  expandedFirst?: string;
  expandedLast?: string;
}

export function describeCidr(c: Cidr): CidrRange {
  const base: CidrRange = {
    cidr: formatCidr(c),
    version: c.version,
    prefix: c.prefix,
    first: formatIp(c.network, c.version),
    last: formatIp(c.last, c.version),
    total: formatBig(c.size),
    notAligned: c.address !== c.network,
  };
  if (c.version === 4) {
    const mask = maskFromPrefix(c.prefix, 32);
    base.mask = formatIpv4(mask);
    base.wildcard = formatIpv4(~mask & 0xffffffffn);
  } else {
    base.expandedFirst = expandIpv6(c.network);
    base.expandedLast = expandIpv6(c.last);
  }
  return base;
}

/** CIDR → faixa de endereços. */
export function cidrToRange(input: string): CidrRange | { error: string } {
  if (!input.trim()) return { error: '' };
  const c = parseCidr(input);
  if (!c) {
    return {
      error: 'Bloco inválido. Use algo como 10.0.0.0/8 ou 2001:db8::/32.',
    };
  }
  return describeCidr(c);
}

export interface RangeResult {
  blocks: string[];
  truncated: boolean;
  total: string;
}

/**
 * Faixa → menor lista de blocos CIDR. Aceita "início - fim" em um campo ou
 * os dois endereços separados.
 */
export function rangeToCidr(
  startInput: string,
  endInput: string,
): RangeResult | { error: string } {
  const start = parseIp(startInput);
  const end = parseIp(endInput);
  if (!startInput.trim() || !endInput.trim()) return { error: '' };
  if (!start) return { error: 'Endereço inicial inválido.' };
  if (!end) return { error: 'Endereço final inválido.' };
  if (start.version !== end.version) {
    return {
      error: 'Os dois endereços precisam ser da mesma versão (IPv4 ou IPv6).',
    };
  }
  const [a, b] =
    start.value <= end.value
      ? [start.value, end.value]
      : [end.value, start.value];
  const r = rangeToCidrs(a, b, start.version, 512);
  return {
    blocks: r.blocks.map(formatCidr),
    truncated: r.truncated,
    total: formatBig(b - a + 1n),
  };
}

/** Junta blocos sobrepostos ou vizinhos na menor lista possível. */
export function aggregate(input: string): {
  blocks: string[];
  invalid: string[];
  before: number;
} {
  const lines = input
    .split(/[\s,;]+/)
    .map((l) => l.trim())
    .filter(Boolean);
  const invalid: string[] = [];
  const byVersion: Record<4 | 6, [bigint, bigint][]> = { 4: [], 6: [] };
  for (const line of lines) {
    const c = parseCidr(line);
    if (!c) {
      invalid.push(line);
      continue;
    }
    byVersion[c.version].push([c.network, c.last]);
  }
  const blocks: string[] = [];
  for (const version of [4, 6] as const) {
    const ranges = byVersion[version].sort((x, y) =>
      x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0,
    );
    const merged: [bigint, bigint][] = [];
    for (const [s, e] of ranges) {
      const last = merged[merged.length - 1];
      if (last && s <= last[1] + 1n) {
        if (e > last[1]) last[1] = e;
      } else merged.push([s, e]);
    }
    for (const [s, e] of merged) {
      blocks.push(...rangeToCidrs(s, e, version, 10000).blocks.map(formatCidr));
    }
  }
  return { blocks, invalid, before: lines.length - invalid.length };
}
