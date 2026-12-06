import { describe, expect, it } from 'vitest';
import { aggregate, cidrToRange, rangeToCidr } from './lib';

describe('cidrToRange', () => {
  it('IPv4', () => {
    const r = cidrToRange('172.16.5.4/12');
    if ('error' in r) throw new Error(r.error);
    expect(r.cidr).toBe('172.16.0.0/12');
    expect(r.first).toBe('172.16.0.0');
    expect(r.last).toBe('172.31.255.255');
    expect(r.total).toBe('1.048.576');
    expect(r.mask).toBe('255.240.0.0');
    expect(r.wildcard).toBe('0.15.255.255');
    expect(r.notAligned).toBe(true);
  });
  it('IPv6', () => {
    const r = cidrToRange('2001:db8::/48');
    if ('error' in r) throw new Error(r.error);
    expect(r.first).toBe('2001:db8::');
    expect(r.last).toBe('2001:db8:0:ffff:ffff:ffff:ffff:ffff');
    expect(r.expandedFirst).toBe('2001:0db8:0000:0000:0000:0000:0000:0000');
  });
  it('erro', () => {
    expect('error' in cidrToRange('300.0.0.0/8')).toBe(true);
  });
});

describe('rangeToCidr', () => {
  it('quebra a faixa', () => {
    const r = rangeToCidr('10.0.0.0', '10.0.2.255');
    if ('error' in r) throw new Error(r.error);
    expect(r.blocks).toEqual(['10.0.0.0/23', '10.0.2.0/24']);
    expect(r.total).toBe('768');
  });
  it('aceita ordem invertida e IPv6', () => {
    const r = rangeToCidr('2001:db8::ff', '2001:db8::');
    if ('error' in r) throw new Error(r.error);
    expect(r.blocks).toEqual(['2001:db8::/120']);
  });
  it('recusa versões misturadas', () => {
    expect('error' in rangeToCidr('10.0.0.1', '::1')).toBe(true);
  });
});

describe('aggregate', () => {
  it('junta vizinhos e sobrepostos', () => {
    const r = aggregate(
      '192.168.0.0/24\n192.168.1.0/24\n192.168.0.128/25\nfoo',
    );
    expect(r.blocks).toEqual(['192.168.0.0/23']);
    expect(r.invalid).toEqual(['foo']);
    expect(r.before).toBe(3);
  });
  it('mantém separados os não contíguos', () => {
    expect(aggregate('10.0.0.0/24, 10.0.2.0/24').blocks).toEqual([
      '10.0.0.0/24',
      '10.0.2.0/24',
    ]);
  });
});
