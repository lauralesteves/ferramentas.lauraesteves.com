import { describe, expect, it } from 'vitest';
import { inspectUuid, styleUuid, uuidV4, uuidV7Batch } from './lib';

const RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

describe('uuidV4', () => {
  it('tem versão 4 e variante RFC', () => {
    for (let i = 0; i < 100; i++) {
      const u = uuidV4();
      expect(u).toMatch(RE);
      expect(u[14]).toBe('4');
      expect('89ab').toContain(u[19]);
    }
  });
});

describe('uuidV7Batch', () => {
  it('embute o timestamp e sai em ordem no mesmo milissegundo', () => {
    const ms = 1_733_500_000_000;
    const list = uuidV7Batch(500, () => ms);
    expect(list).toHaveLength(500);
    expect(new Set(list).size).toBe(500);
    expect([...list].sort()).toEqual(list);
    for (const u of list) {
      expect(u).toMatch(RE);
      expect(u[14]).toBe('7');
      expect('89ab').toContain(u[19]);
    }
    expect(inspectUuid(list[0])?.date?.getTime()).toBe(ms);
  });

  it('avança o milissegundo se o contador estourar', () => {
    const list = uuidV7Batch(5000, () => 1000);
    expect([...list].sort()).toEqual(list);
  });
});

describe('styleUuid e inspectUuid', () => {
  const u = '0190f3a2-7b1c-7d3e-8f00-123456789abc';
  it('aplica estilo', () => {
    expect(styleUuid(u, { upper: true, hyphens: false, braces: false })).toBe(
      '0190F3A27B1C7D3E8F00123456789ABC',
    );
    expect(styleUuid(u, { upper: false, hyphens: true, braces: true })).toBe(
      `{${u}}`,
    );
  });

  it('reconhece versão, variante e data', () => {
    expect(inspectUuid('{0190F3A27B1C7D3E8F00123456789ABC}')).toMatchObject({
      canonical: u,
      version: 7,
      variant: 'RFC 9562',
    });
    expect(inspectUuid('00000000-0000-0000-0000-000000000000')?.nil).toBe(true);
    expect(inspectUuid('não é uuid')).toBeNull();
    // UUID v1 conhecido: c232ab00-9414-11ec-b3c8-9f6bdeced846 = 2022-02-22T19:22:22Z
    expect(
      inspectUuid('c232ab00-9414-11ec-b3c8-9f6bdeced846')?.date?.toISOString(),
    ).toBe('2022-02-22T19:22:22.000Z');
  });
});
