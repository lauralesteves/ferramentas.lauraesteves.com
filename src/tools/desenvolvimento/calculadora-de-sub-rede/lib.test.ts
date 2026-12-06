import { describe, expect, it } from 'vitest';
import { parseIpv4 } from '../_shared/b-ip';
import {
  divide,
  parsePrefix,
  parseSubnetInput,
  scopeOf,
  splitBits,
  subnetInfo,
  validSplit,
} from './lib';

const ip = (s: string) => parseIpv4(s) as bigint;

describe('subnetInfo', () => {
  it('calcula uma /24 privada', () => {
    const s = subnetInfo(ip('192.168.1.130'), 24);
    expect(s.network).toBe('192.168.1.0');
    expect(s.broadcast).toBe('192.168.1.255');
    expect(s.mask).toBe('255.255.255.0');
    expect(s.wildcard).toBe('0.0.0.255');
    expect(s.firstHost).toBe('192.168.1.1');
    expect(s.lastHost).toBe('192.168.1.254');
    expect(s.total).toBe(256);
    expect(s.usable).toBe(254);
    expect(s.ipClass).toBe('C');
    expect(s.isPrivate).toBe(true);
    expect(s.reverse).toBe('130.1.168.192.in-addr.arpa');
    expect(s.hex).toBe('0xC0A80182');
    expect(s.binary.mask).toBe('11111111.11111111.11111111.00000000');
  });

  it('trata /31 e /32', () => {
    const p2p = subnetInfo(ip('10.0.0.0'), 31);
    expect(p2p.usable).toBe(2);
    expect(p2p.firstHost).toBe('10.0.0.0');
    expect(p2p.lastHost).toBe('10.0.0.1');
    expect(subnetInfo(ip('8.8.8.8'), 32).usable).toBe(1);
  });

  it('trata /0', () => {
    const all = subnetInfo(ip('1.2.3.4'), 0);
    expect(all.total).toBe(4294967296);
    expect(all.network).toBe('0.0.0.0');
    expect(all.broadcast).toBe('255.255.255.255');
  });
});

describe('scopeOf', () => {
  it('classifica faixas', () => {
    expect(scopeOf(ip('8.8.8.8')).isPrivate).toBe(false);
    expect(scopeOf(ip('172.20.0.1')).isPrivate).toBe(true);
    expect(scopeOf(ip('172.32.0.1')).isPrivate).toBe(false);
    expect(scopeOf(ip('100.70.0.1')).scope).toMatch(/CGNAT/);
    expect(scopeOf(ip('127.0.0.1')).scope).toMatch(/Loopback/);
    expect(scopeOf(ip('224.0.0.1')).scope).toBe('Multicast');
  });
});

describe('entrada', () => {
  it('lê prefixos e máscaras', () => {
    expect(parsePrefix('/24')).toBe(24);
    expect(parsePrefix('255.255.240.0')).toBe(20);
    expect(parsePrefix('255.0.255.0')).toBeNull();
    expect(parsePrefix('33')).toBeNull();
  });
  it('aceita prefixo no campo do IP', () => {
    expect(parseSubnetInput('10.0.0.1/8', '24')).toEqual({
      address: ip('10.0.0.1'),
      prefix: 8,
    });
    expect(parseSubnetInput('10.0.0.1 255.255.0.0', '24')).toEqual({
      address: ip('10.0.0.1'),
      prefix: 16,
    });
    expect('error' in parseSubnetInput('10.0.0', '24')).toBe(true);
  });
});

describe('divide', () => {
  it('divide uma /24 em /26', () => {
    const r = divide(ip('192.168.1.0'), 24, 26);
    expect(r.count).toBe(4);
    expect(r.rows[1]).toEqual({
      cidr: '192.168.1.64/26',
      first: '192.168.1.65',
      last: '192.168.1.126',
      broadcast: '192.168.1.127',
    });
  });
  it('limita a quantidade de linhas', () => {
    const r = divide(ip('10.0.0.0'), 8, 24, 10);
    expect(r.count).toBe(65536);
    expect(r.rows).toHaveLength(10);
  });
});

describe('splitBits e validSplit', () => {
  it('separa rede e hosts', () => {
    expect(splitBits('11111111.11110000', 12)).toEqual({
      net: '11111111.1111',
      host: '0000',
    });
    expect(splitBits('11111111.00000000', 8)).toEqual({
      net: '11111111',
      host: '.00000000',
    });
  });
  it('corrige divisão inválida', () => {
    expect(validSplit(24, 26)).toBe(26);
    expect(validSplit(28, 26)).toBe(30);
    expect(validSplit(31, 20)).toBe(32);
    expect(validSplit(32, 30)).toBeNull();
  });
});
