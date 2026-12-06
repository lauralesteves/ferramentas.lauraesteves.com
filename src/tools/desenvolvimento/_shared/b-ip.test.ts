import { describe, expect, it } from 'vitest';
import {
  expandIpv6,
  formatBig,
  formatCidr,
  formatIpv4,
  formatIpv6,
  parseCidr,
  parseIpv4,
  parseIpv6,
  prefixFromMask,
  rangeToCidrs,
} from './b-ip';

describe('IPv4', () => {
  it('lê e escreve', () => {
    expect(parseIpv4('192.168.0.1')).toBe(0xc0a80001n);
    expect(formatIpv4(0xc0a80001n)).toBe('192.168.0.1');
  });
  it('rejeita inválidos', () => {
    for (const bad of [
      '256.1.1.1',
      '1.2.3',
      '01.2.3.4',
      'a.b.c.d',
      '1.2.3.4.5',
    ]) {
      expect(parseIpv4(bad)).toBeNull();
    }
  });
  it('converte máscara em prefixo', () => {
    expect(prefixFromMask(parseIpv4('255.255.255.0') as bigint)).toBe(24);
    expect(prefixFromMask(parseIpv4('255.0.255.0') as bigint)).toBeNull();
  });
});

describe('IPv6', () => {
  it('lê formas comprimidas e com IPv4 embutido', () => {
    expect(parseIpv6('::1')).toBe(1n);
    expect(parseIpv6('::')).toBe(0n);
    expect(parseIpv6('::ffff:192.168.0.1')).toBe(0xffffc0a80001n);
    expect(expandIpv6(parseIpv6('2001:db8::1') as bigint)).toBe(
      '2001:0db8:0000:0000:0000:0000:0000:0001',
    );
  });
  it('rejeita inválidos', () => {
    for (const bad of [
      '1::2::3',
      '12345::',
      ':::',
      '1:2:3:4:5:6:7:8:9',
      'g::1',
    ]) {
      expect(parseIpv6(bad)).toBeNull();
    }
  });
  it('comprime conforme RFC 5952', () => {
    expect(formatIpv6(parseIpv6('2001:0db8:0:0:1:0:0:1') as bigint)).toBe(
      '2001:db8::1:0:0:1',
    );
    expect(formatIpv6(parseIpv6('2001:db8:0:1:1:1:1:1') as bigint)).toBe(
      '2001:db8:0:1:1:1:1:1',
    );
    expect(formatIpv6(0n)).toBe('::');
  });
});

describe('CIDR', () => {
  it('calcula rede e último endereço', () => {
    const c = parseCidr('192.168.1.130/25');
    expect(c && formatCidr(c)).toBe('192.168.1.128/25');
    expect(c && formatIpv4(c.last)).toBe('192.168.1.255');
    expect(c?.size).toBe(128n);
  });
  it('aceita máscara pontuada e IP sozinho', () => {
    expect(parseCidr('10.1.2.3 255.255.0.0')?.prefix).toBe(16);
    expect(parseCidr('10.1.2.3')?.prefix).toBe(32);
    expect(parseCidr('2001:db8::/32')?.size).toBe(1n << 96n);
    expect(parseCidr('10.0.0.0/33')).toBeNull();
  });
  it('quebra uma faixa em blocos mínimos', () => {
    const start = parseIpv4('192.168.0.1') as bigint;
    const end = parseIpv4('192.168.0.10') as bigint;
    expect(rangeToCidrs(start, end, 4).blocks.map(formatCidr)).toEqual([
      '192.168.0.1/32',
      '192.168.0.2/31',
      '192.168.0.4/30',
      '192.168.0.8/31',
      '192.168.0.10/32',
    ]);
    expect(
      rangeToCidrs(0n, (1n << 32n) - 1n, 4).blocks.map(formatCidr),
    ).toEqual(['0.0.0.0/0']);
  });
  it('formata números grandes', () => {
    expect(formatBig(4294967296n)).toBe('4.294.967.296');
  });
});
