/** Malhas de teste. */

/** Cubo (ou caixa) com 12 triângulos, de (x0,y0,0) a (x0+sx, y0+sy, sz). */
export function boxTriangles(
  sx: number,
  sy: number,
  sz: number,
  x0 = 0,
  y0 = 0,
): number[] {
  const v = [
    [x0, y0, 0],
    [x0 + sx, y0, 0],
    [x0 + sx, y0 + sy, 0],
    [x0, y0 + sy, 0],
    [x0, y0, sz],
    [x0 + sx, y0, sz],
    [x0 + sx, y0 + sy, sz],
    [x0, y0 + sy, sz],
  ];
  const faces = [
    [0, 2, 1],
    [0, 3, 2],
    [4, 5, 6],
    [4, 6, 7],
    [0, 1, 5],
    [0, 5, 4],
    [1, 2, 6],
    [1, 6, 5],
    [2, 3, 7],
    [2, 7, 6],
    [3, 0, 4],
    [3, 4, 7],
  ];
  return faces.flatMap((f) => f.flatMap((i) => v[i]));
}

export function toAsciiStl(tris: number[], name = 'cubo'): string {
  const lines = [`solid ${name}`];
  for (let t = 0; t < tris.length; t += 9) {
    lines.push('  facet normal 0 0 0', '    outer loop');
    for (let k = 0; k < 9; k += 3) {
      lines.push(
        `      vertex ${tris[t + k]} ${tris[t + k + 1]} ${tris[t + k + 2]}`,
      );
    }
    lines.push('    endloop', '  endfacet');
  }
  lines.push(`endsolid ${name}`);
  return lines.join('\n');
}

export function toBinaryStl(
  tris: number[],
  header = 'solid binario',
): ArrayBuffer {
  const count = tris.length / 9;
  const buffer = new ArrayBuffer(84 + count * 50);
  const view = new DataView(buffer);
  new Uint8Array(buffer).set(new TextEncoder().encode(header).slice(0, 80));
  view.setUint32(80, count, true);
  for (let t = 0; t < count; t++) {
    for (let k = 0; k < 9; k++) {
      view.setFloat32(84 + t * 50 + 12 + k * 4, tris[t * 9 + k], true);
    }
  }
  return buffer;
}
