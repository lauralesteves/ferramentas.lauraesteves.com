import {
  formatIpv4,
  makeCidr,
  maskFromPrefix,
  parseIpv4,
  prefixFromMask,
  toBinary,
} from '../_shared/b-ip';

export interface SubnetInfo {
  address: string;
  prefix: number;
  cidr: string;
  network: string;
  broadcast: string;
  mask: string;
  wildcard: string;
  firstHost: string;
  lastHost: string;
  /** Total de endereços no bloco. */
  total: number;
  /** Hosts utilizáveis (descontando rede e broadcast, exceto /31 e /32). */
  usable: number;
  ipClass: string;
  scope: string;
  isPrivate: boolean;
  binary: { address: string; mask: string; network: string; broadcast: string };
  hex: string;
  integer: number;
  reverse: string;
}

/** Classe histórica (antes do CIDR) pelo primeiro octeto. */
export function ipClass(first: number): string {
  if (first < 128) return 'A';
  if (first < 192) return 'B';
  if (first < 224) return 'C';
  if (first < 240) return 'D (multicast)';
  return 'E (experimental)';
}

const RANGES: { cidr: string; scope: string; private?: boolean }[] = [
  { cidr: '0.0.0.0/8', scope: 'Esta rede (não roteável)' },
  { cidr: '10.0.0.0/8', scope: 'Privado (RFC 1918)', private: true },
  {
    cidr: '100.64.0.0/10',
    scope: 'CGNAT, compartilhado entre provedores (RFC 6598)',
    private: true,
  },
  { cidr: '127.0.0.0/8', scope: 'Loopback (a própria máquina)', private: true },
  { cidr: '169.254.0.0/16', scope: 'Link-local (APIPA)', private: true },
  { cidr: '172.16.0.0/12', scope: 'Privado (RFC 1918)', private: true },
  { cidr: '192.0.0.0/24', scope: 'Reservado para protocolos (IETF)' },
  { cidr: '192.0.2.0/24', scope: 'Documentação (TEST-NET-1)' },
  { cidr: '192.168.0.0/16', scope: 'Privado (RFC 1918)', private: true },
  { cidr: '198.18.0.0/15', scope: 'Testes de desempenho (RFC 2544)' },
  { cidr: '198.51.100.0/24', scope: 'Documentação (TEST-NET-2)' },
  { cidr: '203.0.113.0/24', scope: 'Documentação (TEST-NET-3)' },
  { cidr: '224.0.0.0/4', scope: 'Multicast' },
  { cidr: '255.255.255.255/32', scope: 'Broadcast limitado' },
  { cidr: '240.0.0.0/4', scope: 'Reservado (uso futuro)' },
];

export function scopeOf(address: bigint): {
  scope: string;
  isPrivate: boolean;
} {
  for (const r of RANGES) {
    const [net, p] = r.cidr.split('/');
    const prefix = Number(p);
    const mask = maskFromPrefix(prefix, 32);
    if ((address & mask) === (parseIpv4(net) as bigint)) {
      return { scope: r.scope, isPrivate: Boolean(r.private) };
    }
  }
  return { scope: 'Público (roteável na internet)', isPrivate: false };
}

/**
 * Lê o prefixo a partir de "24", "/24" ou "255.255.255.0".
 * Retorna null se for inválido.
 */
export function parsePrefix(input: string): number | null {
  const text = input.trim().replace(/^\//, '');
  if (/^\d{1,2}$/.test(text)) {
    const n = Number(text);
    return n <= 32 ? n : null;
  }
  const mask = parseIpv4(text);
  return mask === null ? null : prefixFromMask(mask);
}

/** Aceita "192.168.1.10" + prefixo, ou "192.168.1.10/24" / "192.168.1.10 255.255.255.0" no próprio campo. */
export function parseSubnetInput(
  ipInput: string,
  prefixInput: string,
): { address: bigint; prefix: number } | { error: string } {
  const text = ipInput.trim();
  if (!text) return { error: 'Digite um endereço IPv4.' };
  const [ipPart, inlinePrefix] = text.split(/\s*\/\s*|\s+/);
  const address = parseIpv4(ipPart);
  if (address === null) {
    return { error: 'Endereço IPv4 inválido. Use o formato 192.168.0.1.' };
  }
  const prefix = parsePrefix(inlinePrefix ?? prefixInput);
  if (prefix === null) {
    return {
      error:
        'Máscara inválida. Use um prefixo de 0 a 32 ou uma máscara como 255.255.255.0.',
    };
  }
  return { address, prefix };
}

export function subnetInfo(address: bigint, prefix: number): SubnetInfo {
  const c = makeCidr(4, address, prefix);
  const mask = maskFromPrefix(prefix, 32);
  const wildcard = ~mask & 0xffffffffn;
  const total = Number(c.size);
  let first = c.network;
  let last = c.last;
  let usable = total;
  if (prefix <= 30) {
    first = c.network + 1n;
    last = c.last - 1n;
    usable = total - 2;
  }
  const octets = formatIpv4(address).split('.');
  const { scope, isPrivate } = scopeOf(address);
  return {
    address: formatIpv4(address),
    prefix,
    cidr: `${formatIpv4(c.network)}/${prefix}`,
    network: formatIpv4(c.network),
    broadcast: formatIpv4(c.last),
    mask: formatIpv4(mask),
    wildcard: formatIpv4(wildcard),
    firstHost: formatIpv4(first),
    lastHost: formatIpv4(last),
    total,
    usable,
    ipClass: ipClass(Number(octets[0])),
    scope,
    isPrivate,
    binary: {
      address: toBinary(address, 32),
      mask: toBinary(mask, 32),
      network: toBinary(c.network, 32),
      broadcast: toBinary(c.last, 32),
    },
    hex: `0x${address.toString(16).toUpperCase().padStart(8, '0')}`,
    integer: Number(address),
    reverse: `${[...octets].reverse().join('.')}.in-addr.arpa`,
  };
}

export interface SubnetRow {
  cidr: string;
  first: string;
  last: string;
  broadcast: string;
}

/** Divide a rede em sub-redes de `newPrefix` (até `limit` linhas). */
export function divide(
  address: bigint,
  prefix: number,
  newPrefix: number,
  limit = 256,
): { rows: SubnetRow[]; count: number } {
  if (newPrefix < prefix || newPrefix > 32) return { rows: [], count: 0 };
  const base = makeCidr(4, address, prefix).network;
  const count = 2 ** (newPrefix - prefix);
  const size = 1n << BigInt(32 - newPrefix);
  const rows: SubnetRow[] = [];
  for (let i = 0; i < Math.min(count, limit); i += 1) {
    const net = base + size * BigInt(i);
    const end = net + size - 1n;
    const hosts = newPrefix <= 30;
    rows.push({
      cidr: `${formatIpv4(net)}/${newPrefix}`,
      first: formatIpv4(hosts ? net + 1n : net),
      last: formatIpv4(hosts ? end - 1n : end),
      broadcast: formatIpv4(end),
    });
  }
  return { rows, count };
}

/** Separa um binário pontuado em parte da rede e parte dos hosts. */
export function splitBits(
  dotted: string,
  prefix: number,
): { net: string; host: string } {
  let net = '';
  let host = '';
  let bits = 0;
  for (const ch of dotted) {
    if (ch === '.') {
      if (bits < prefix) net += ch;
      else host += ch;
      continue;
    }
    if (bits < prefix) net += ch;
    else host += ch;
    bits += 1;
  }
  return { net, host };
}

/** Prefixo de divisão válido para a rede atual (maior que ela, no máximo 16 bits a mais). */
export function validSplit(prefix: number, wanted: number): number | null {
  if (prefix >= 32) return null;
  if (wanted > prefix && wanted <= Math.min(32, prefix + 16)) return wanted;
  return Math.min(32, prefix + 2);
}
