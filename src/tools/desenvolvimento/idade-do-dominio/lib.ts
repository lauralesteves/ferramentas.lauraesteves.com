/** Consulta RDAP (sucessor do WHOIS) e interpretação da resposta. */

export class DomainError extends Error {}

/** Limpa o que a pessoa colou: tira protocolo, caminho, porta e "www.". */
export function normalizeDomain(input: string): string {
  let s = input.trim().toLowerCase();
  s = s.replace(/^[a-z][a-z0-9+.-]*:\/\//, '');
  s = s.split(/[/?#]/)[0];
  s = s
    .replace(/^[^@]*@/, '')
    .replace(/:\d+$/, '')
    .replace(/\.$/, '');
  s = s.replace(/^www\./, '');
  if (!s) throw new DomainError('Digite um domínio, como exemplo.com.br.');
  let ascii: string;
  try {
    ascii = new URL(`http://${s}`).hostname;
  } catch {
    throw new DomainError('Isso não parece um domínio válido.');
  }
  if (/^\d+\.\d+\.\d+\.\d+$/.test(ascii) || ascii.startsWith('['))
    throw new DomainError('Digite um domínio, não um endereço IP.');
  if (!ascii.includes('.'))
    throw new DomainError('Falta a extensão (ex.: .com, .com.br).');
  if (
    !/^[a-z0-9.-]+$/.test(ascii) ||
    ascii.split('.').some((l) => !l || l.length > 63)
  )
    throw new DomainError('Isso não parece um domínio válido.');
  return ascii;
}

export const tldOf = (domain: string) => domain.split('.').pop() ?? '';

export function rdapUrl(domain: string): string {
  return tldOf(domain) === 'br'
    ? `https://rdap.registro.br/domain/${domain}`
    : `https://rdap.org/domain/${domain}`;
}

export interface DomainInfo {
  domain: string;
  registered?: Date;
  expires?: Date;
  updated?: Date;
  registrar?: string;
  registrant?: string;
  status: string[];
  nameservers: string[];
  dnssec?: boolean;
}

interface RdapEntity {
  roles?: string[];
  vcardArray?: [string, [string, unknown, string, unknown][]];
  publicIds?: { type: string; identifier: string }[];
  handle?: string;
  entities?: RdapEntity[];
}

interface RdapDomain {
  ldhName?: string;
  unicodeName?: string;
  events?: { eventAction: string; eventDate: string }[];
  entities?: RdapEntity[];
  status?: string[];
  nameservers?: { ldhName?: string }[];
  secureDNS?: { delegationSigned?: boolean };
}

const vcardName = (e: RdapEntity): string | undefined => {
  const props = e.vcardArray?.[1] ?? [];
  const fn = props.find((p) => p[0] === 'fn')?.[3];
  const org = props.find((p) => p[0] === 'org')?.[3];
  const value =
    (typeof fn === 'string' && fn.trim()) ||
    (typeof org === 'string' && org.trim());
  return value || undefined;
};

function findRole(
  entities: RdapEntity[] | undefined,
  role: string,
): RdapEntity | undefined {
  for (const e of entities ?? []) {
    if (e.roles?.includes(role)) return e;
    const nested = findRole(e.entities, role);
    if (nested) return nested;
  }
  return undefined;
}

const date = (s: string | undefined) => {
  if (!s) return undefined;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? undefined : d;
};

const STATUS_PT: Record<string, string> = {
  active: 'ativo',
  inactive: 'inativo',
  'client transfer prohibited': 'transferência bloqueada (registrar)',
  'server transfer prohibited': 'transferência bloqueada (registro)',
  'client delete prohibited': 'exclusão bloqueada (registrar)',
  'server delete prohibited': 'exclusão bloqueada (registro)',
  'client update prohibited': 'alteração bloqueada (registrar)',
  'server update prohibited': 'alteração bloqueada (registro)',
  'client hold': 'suspenso (registrar)',
  'server hold': 'suspenso (registro)',
  'pending delete': 'exclusão pendente',
  'redemption period': 'período de resgate',
  'auto renew period': 'renovação automática',
  'pending transfer': 'transferência pendente',
  ok: 'ok',
};

export const translateStatus = (s: string) => STATUS_PT[s.toLowerCase()] ?? s;

export function parseRdap(json: RdapDomain, fallback: string): DomainInfo {
  const event = (action: string) =>
    date(json.events?.find((e) => e.eventAction === action)?.eventDate);
  const registrar = findRole(json.entities, 'registrar');
  const registrant = findRole(json.entities, 'registrant');
  return {
    domain: (json.unicodeName || json.ldhName || fallback).toLowerCase(),
    registered: event('registration'),
    expires: event('expiration'),
    updated: event('last changed'),
    registrar: registrar
      ? (vcardName(registrar) ?? registrar.handle)
      : undefined,
    registrant: registrant ? vcardName(registrant) : undefined,
    status: json.status ?? [],
    nameservers: (json.nameservers ?? [])
      .map((n) => n.ldhName?.toLowerCase())
      .filter((n): n is string => Boolean(n)),
    dnssec: json.secureDNS?.delegationSigned,
  };
}

export interface Ymd {
  years: number;
  months: number;
  days: number;
  totalDays: number;
}

/** Diferença em anos, meses e dias de calendário (UTC). */
export function diffYmd(from: Date, to: Date): Ymd {
  const sign = to >= from ? 1 : -1;
  const [a, b] = sign > 0 ? [from, to] : [to, from];
  let months =
    (b.getUTCFullYear() - a.getUTCFullYear()) * 12 +
    (b.getUTCMonth() - a.getUTCMonth());
  const anchorFor = (m: number) => {
    const y = a.getUTCFullYear();
    const target = a.getUTCMonth() + m;
    const lastDay = new Date(Date.UTC(y, target + 1, 0)).getUTCDate();
    return Date.UTC(y, target, Math.min(a.getUTCDate(), lastDay));
  };
  if (
    anchorFor(months) >
    Date.UTC(b.getUTCFullYear(), b.getUTCMonth(), b.getUTCDate())
  )
    months -= 1;
  const anchor = anchorFor(months);
  const days = Math.round(
    (Date.UTC(b.getUTCFullYear(), b.getUTCMonth(), b.getUTCDate()) - anchor) /
      86400000,
  );
  const years = Math.floor(months / 12);
  months %= 12;
  const totalDays = Math.floor((b.getTime() - a.getTime()) / 86400000);
  return { years, months, days, totalDays: sign * totalDays };
}

export function formatYmd({ years, months, days }: Ymd): string {
  const parts: string[] = [];
  if (years) parts.push(`${years} ano${years === 1 ? '' : 's'}`);
  if (months) parts.push(`${months} ${months === 1 ? 'mês' : 'meses'}`);
  if (days || parts.length === 0)
    parts.push(`${days} dia${days === 1 ? '' : 's'}`);
  return parts.length > 1
    ? `${parts.slice(0, -1).join(', ')} e ${parts[parts.length - 1]}`
    : parts[0];
}

type Fetcher = typeof fetch;

async function fetchJson(url: string, fetcher: Fetcher, signal?: AbortSignal) {
  const res = await fetcher(url, {
    headers: { Accept: 'application/rdap+json, application/json' },
    signal,
  });
  return res;
}

/** Busca no IANA qual servidor RDAP atende o TLD. */
async function bootstrapUrl(
  domain: string,
  fetcher: Fetcher,
  signal?: AbortSignal,
) {
  const res = await fetcher('https://data.iana.org/rdap/dns.json', { signal });
  if (!res.ok) return null;
  const data = (await res.json()) as { services: [string[], string[]][] };
  const tld = tldOf(domain);
  const service = data.services.find(([tlds]) => tlds.includes(tld));
  const base =
    service?.[1].find((u) => u.startsWith('https://')) ?? service?.[1][0];
  return base ? `${base.replace(/\/?$/, '/')}domain/${domain}` : null;
}

export async function lookupDomain(
  domain: string,
  fetcher: Fetcher = fetch,
  signal?: AbortSignal,
): Promise<DomainInfo> {
  let res: Response | null = null;
  try {
    res = await fetchJson(rdapUrl(domain), fetcher, signal);
  } catch (error) {
    if ((error as Error).name === 'AbortError') throw error;
    // Falha de rede ou CORS: tenta direto no servidor do TLD.
    try {
      const url = await bootstrapUrl(domain, fetcher, signal);
      if (url) res = await fetchJson(url, fetcher, signal);
    } catch (inner) {
      if ((inner as Error).name === 'AbortError') throw inner;
    }
    if (!res)
      throw new DomainError(
        'Não consegui falar com o servidor RDAP. Pode ser falta de internet, um bloqueador de anúncios ou o servidor do registro recusando consultas do navegador (CORS). Tente de novo em instantes.',
      );
  }
  if (res.status === 404)
    throw new DomainError(
      `O domínio ${domain} não foi encontrado. Ele pode estar livre para registro, ou ser um subdomínio (consulte só o domínio principal).`,
    );
  if (res.status === 429)
    throw new DomainError(
      'Muitas consultas seguidas. Espere um minuto e tente de novo.',
    );
  if (res.status === 400 || res.status === 422)
    throw new DomainError(
      'O servidor RDAP recusou esse domínio como inválido.',
    );
  if (!res.ok)
    throw new DomainError(
      `O servidor RDAP respondeu com erro ${res.status}. A extensão .${tldOf(domain)} pode não ter RDAP público.`,
    );
  let json: RdapDomain;
  try {
    json = (await res.json()) as RdapDomain;
  } catch {
    throw new DomainError(
      'A resposta do servidor RDAP veio num formato inesperado.',
    );
  }
  return parseRdap(json, domain);
}
