import { describe, expect, it } from 'vitest';
import {
  DomainError,
  diffYmd,
  formatYmd,
  lookupDomain,
  normalizeDomain,
  parseRdap,
  rdapUrl,
} from './lib';

describe('normalizeDomain', () => {
  it('limpa URLs e converte IDN', () => {
    expect(normalizeDomain('https://www.Exemplo.com.br/pagina?x=1')).toBe(
      'exemplo.com.br',
    );
    expect(normalizeDomain('exemplo.com:8080')).toBe('exemplo.com');
    expect(normalizeDomain('café.com.br')).toBe('xn--caf-dma.com.br');
  });

  it('recusa entradas inválidas', () => {
    expect(() => normalizeDomain('')).toThrow(DomainError);
    expect(() => normalizeDomain('localhost')).toThrow(/extensão/);
    expect(() => normalizeDomain('192.168.0.1')).toThrow(/IP/);
  });

  it('escolhe o servidor RDAP', () => {
    expect(rdapUrl('exemplo.com.br')).toBe(
      'https://rdap.registro.br/domain/exemplo.com.br',
    );
    expect(rdapUrl('exemplo.com')).toBe('https://rdap.org/domain/exemplo.com');
  });
});

const SAMPLE = {
  ldhName: 'EXEMPLO.COM',
  events: [
    { eventAction: 'registration', eventDate: '1995-08-14T04:00:00Z' },
    { eventAction: 'expiration', eventDate: '2026-08-13T04:00:00Z' },
    { eventAction: 'last changed', eventDate: '2024-08-14T07:01:34Z' },
  ],
  entities: [
    {
      roles: ['registrar'],
      handle: '376',
      vcardArray: [
        'vcard',
        [
          ['version', {}, 'text', '4.0'],
          ['fn', {}, 'text', 'RESERVED-Internet Assigned Numbers Authority'],
        ],
      ],
    },
  ],
  status: ['client delete prohibited', 'client transfer prohibited'],
  nameservers: [
    { ldhName: 'A.IANA-SERVERS.NET' },
    { ldhName: 'B.IANA-SERVERS.NET' },
  ],
  secureDNS: { delegationSigned: true },
};

describe('parseRdap', () => {
  it('extrai datas, registrar e nameservers', () => {
    const info = parseRdap(SAMPLE as never, 'x');
    expect(info.domain).toBe('exemplo.com');
    expect(info.registered?.toISOString()).toBe('1995-08-14T04:00:00.000Z');
    expect(info.expires?.getUTCFullYear()).toBe(2026);
    expect(info.registrar).toBe('RESERVED-Internet Assigned Numbers Authority');
    expect(info.nameservers).toEqual([
      'a.iana-servers.net',
      'b.iana-servers.net',
    ]);
    expect(info.dnssec).toBe(true);
  });
});

describe('diffYmd', () => {
  it('conta anos, meses e dias', () => {
    const d = diffYmd(
      new Date('1995-08-14T00:00:00Z'),
      new Date('2024-12-06T00:00:00Z'),
    );
    expect(d).toMatchObject({ years: 29, months: 3, days: 22 });
    expect(formatYmd(d)).toBe('29 anos, 3 meses e 22 dias');
    expect(
      formatYmd(diffYmd(new Date('2024-01-31Z'), new Date('2024-03-01Z'))),
    ).toBe('1 mês e 1 dia');
    expect(formatYmd({ years: 0, months: 0, days: 0, totalDays: 0 })).toBe(
      '0 dias',
    );
  });
});

describe('lookupDomain', () => {
  const respond = (status: number, body: unknown = {}) =>
    (async () =>
      new Response(JSON.stringify(body), { status })) as typeof fetch;

  it('interpreta a resposta', async () => {
    const info = await lookupDomain('exemplo.com', respond(200, SAMPLE));
    expect(info.registrar).toMatch(/Assigned Numbers/);
  });

  it('traduz erros HTTP', async () => {
    await expect(lookupDomain('nada.com', respond(404))).rejects.toThrow(
      /não foi encontrado/,
    );
    await expect(lookupDomain('nada.com', respond(429))).rejects.toThrow(
      /Muitas consultas/,
    );
  });

  it('usa o bootstrap da IANA quando o primeiro servidor falha', async () => {
    const calls: string[] = [];
    const fetcher = (async (url: string) => {
      calls.push(url);
      if (url.includes('rdap.org')) throw new TypeError('Failed to fetch');
      if (url.includes('iana.org'))
        return new Response(
          JSON.stringify({
            services: [[['dev'], ['https://rdap.exemplo/v1/']]],
          }),
        );
      return new Response(JSON.stringify(SAMPLE));
    }) as typeof fetch;
    await lookupDomain('site.dev', fetcher);
    expect(calls[2]).toBe('https://rdap.exemplo/v1/domain/site.dev');
  });

  it('explica falha de rede total', async () => {
    const fetcher = (async () => {
      throw new TypeError('Failed to fetch');
    }) as typeof fetch;
    await expect(lookupDomain('site.dev', fetcher)).rejects.toThrow(/CORS/);
  });
});
