import { describe, expect, it } from 'vitest';
import { boxTriangles, toAsciiStl, toBinaryStl } from './fixtures';
import { computeBounds, isBinaryStl, parseStl, placeOnBed } from './stl';

const encode = (s: string) => new TextEncoder().encode(s).buffer as ArrayBuffer;

describe('parseStl', () => {
  it('lê STL ASCII', () => {
    const mesh = parseStl(encode(toAsciiStl(boxTriangles(10, 20, 30), 'peça')));
    expect(mesh.format).toBe('ascii');
    expect(mesh.triangleCount).toBe(12);
    expect(mesh.name).toBe('peça');
    const b = computeBounds(mesh.positions);
    expect(b.max).toEqual([10, 20, 30]);
  });

  it('lê STL binário mesmo com "solid" no cabeçalho', () => {
    const buffer = toBinaryStl(boxTriangles(10, 10, 5), 'solid enganoso');
    expect(isBinaryStl(buffer)).toBe(true);
    const mesh = parseStl(buffer);
    expect(mesh.format).toBe('binary');
    expect(mesh.triangleCount).toBe(12);
    expect(computeBounds(mesh.positions).max).toEqual([10, 10, 5]);
  });

  it('aceita números em notação científica', () => {
    const text = toAsciiStl(boxTriangles(10, 10, 10)).replace(
      / 10 /g,
      ' 1.0e1 ',
    );
    expect(parseStl(encode(text)).triangleCount).toBe(12);
  });

  it('recusa arquivo sem triângulos', () => {
    expect(() => parseStl(encode('solid vazio\nendsolid vazio\n'))).toThrow();
    expect(() => parseStl(new ArrayBuffer(4))).toThrow();
  });
});

describe('placeOnBed', () => {
  it('centraliza na mesa, apoia em Z = 0 e aplica escala', () => {
    const pos = Float32Array.from(
      boxTriangles(10, 10, 10, -50, 30).map((v, i) =>
        i % 3 === 2 ? v + 7 : v,
      ),
    );
    const b = computeBounds(placeOnBed(pos, 2, 220, 200));
    expect(b.min[0]).toBeCloseTo(100);
    expect(b.max[0]).toBeCloseTo(120);
    expect(b.min[1]).toBeCloseTo(90);
    expect(b.min[2]).toBeCloseTo(0);
    expect(b.max[2]).toBeCloseTo(20);
  });
});
