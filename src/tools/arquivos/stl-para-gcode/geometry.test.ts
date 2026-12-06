import { describe, expect, it } from 'vitest';
import { boxTriangles } from './fixtures';
import {
  chainSegments,
  intersectIntervals,
  offsetLoop,
  orientLoops,
  scanLoops,
  signedArea,
  simplifyLoop,
  sliceTriangles,
  subtractIntervals,
} from './geometry';

const square = (x: number, y: number, s: number) => [
  { x, y },
  { x: x + s, y },
  { x: x + s, y: y + s },
  { x, y: y + s },
];

describe('corte e encadeamento', () => {
  it('cortar um cubo gera um quadrado fechado', () => {
    const pos = Float32Array.from(boxTriangles(20, 20, 20));
    const segs = sliceTriangles(pos, 10);
    const { loops, open } = chainSegments(segs);
    expect(open).toBe(0);
    expect(loops).toHaveLength(1);
    const simple = simplifyLoop(loops[0]);
    expect(simple).toHaveLength(4);
    expect(Math.abs(signedArea(simple))).toBeCloseTo(400);
  });

  it('plano fora da peça não gera nada', () => {
    const pos = Float32Array.from(boxTriangles(20, 20, 20));
    expect(sliceTriangles(pos, 25)).toHaveLength(0);
  });

  it('caixa com furo vira contorno anti-horário e furo horário', () => {
    const pos = Float32Array.from([
      ...boxTriangles(30, 30, 10),
      ...boxTriangles(10, 10, 10, 10, 10),
    ]);
    const { loops } = chainSegments(sliceTriangles(pos, 5));
    const oriented = orientLoops(loops.map((l) => simplifyLoop(l)));
    const outer = oriented.find((o) => o.depth === 0);
    const hole = oriented.find((o) => o.depth === 1);
    expect(outer && signedArea(outer.loop)).toBeGreaterThan(0);
    expect(hole && signedArea(hole.loop)).toBeLessThan(0);
  });
});

describe('offsetLoop', () => {
  it('encolhe o contorno externo', () => {
    const out = offsetLoop(square(0, 0, 10), 1);
    expect(out).not.toBeNull();
    expect(signedArea(out ?? [])).toBeCloseTo(64);
    expect(out?.[0].x).toBeCloseTo(1);
    expect(out?.[0].y).toBeCloseTo(1);
  });

  it('aumenta o furo', () => {
    const hole = square(0, 0, 10).reverse();
    expect(signedArea(offsetLoop(hole, 1) ?? [])).toBeCloseTo(-144);
  });

  it('devolve null quando o contorno colapsa', () => {
    expect(offsetLoop(square(0, 0, 1), 0.6)).toBeNull();
  });
});

describe('intervalos', () => {
  it('varre um quadrado', () => {
    const scan = scanLoops([square(0, 0, 10)], 1);
    expect(scan.get(5)).toEqual([0, 10]);
    expect(scan.has(11)).toBe(false);
  });

  it('interseção e diferença', () => {
    expect(intersectIntervals([0, 10, 20, 30], [5, 25])).toEqual([
      5, 10, 20, 25,
    ]);
    expect(subtractIntervals([0, 10, 20, 30], [5, 25])).toEqual([0, 5, 25, 30]);
    expect(subtractIntervals([0, 10], [])).toEqual([0, 10]);
    expect(subtractIntervals([0, 10], [-5, 15])).toEqual([]);
  });
});
