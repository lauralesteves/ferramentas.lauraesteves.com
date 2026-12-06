/** Fatiamento planar: perímetros, camadas sólidas e preenchimento retilíneo. */

import {
  chainSegments,
  type Intervals,
  intersectIntervals,
  type Loop,
  offsetLoop,
  orientLoops,
  rotateLoop,
  scanLoops,
  signedArea,
  simplifyLoop,
  sliceTriangles,
  subtractIntervals,
} from './geometry';

export type PathKind = 'externo' | 'perimetro' | 'solido' | 'preenchimento';

export interface ToolPath {
  kind: PathKind;
  /** Pontos planos [x0, y0, x1, y1, ...] em mm. */
  points: number[];
  closed: boolean;
}

export interface Layer {
  /** Altura do topo da camada (onde o bico imprime). */
  z: number;
  height: number;
  paths: ToolPath[];
}

export interface SliceSettings {
  layerHeight: number;
  firstLayerHeight: number;
  lineWidth: number;
  perimeters: number;
  /** 0 a 100. */
  infillPercent: number;
  bottomLayers: number;
  topLayers: number;
}

export interface SliceResult {
  layers: Layer[];
  /** Laços que não fecharam (sinal de malha com furos). */
  openLoops: number;
}

/** Alturas (topo) de cada camada até cobrir `height`. */
export function layerHeights(
  height: number,
  firstLayer: number,
  layerHeight: number,
): { z: number; height: number }[] {
  const out: { z: number; height: number }[] = [];
  if (height <= 0) return out;
  out.push({ z: firstLayer, height: firstLayer });
  let z = firstLayer;
  while (z + layerHeight / 2 < height - 1e-6) {
    z += layerHeight;
    out.push({ z: round(z), height: layerHeight });
  }
  return out;
}

const round = (v: number) => Math.round(v * 1e6) / 1e6;

export function sliceModel(
  positions: Float32Array,
  settings: SliceSettings,
  onProgress?: (fraction: number) => void,
): SliceResult {
  const w = settings.lineWidth;
  let maxZ = 0;
  for (let i = 2; i < positions.length; i += 3) {
    if (positions[i] > maxZ) maxZ = positions[i];
  }
  const heights = layerHeights(
    maxZ,
    settings.firstLayerHeight,
    settings.layerHeight,
  );

  // Índice dos triângulos por altura mínima, para não testar todos a cada camada.
  const triCount = positions.length / 9;
  const order = new Uint32Array(triCount);
  const minZ = new Float32Array(triCount);
  const maxTriZ = new Float32Array(triCount);
  for (let t = 0; t < triCount; t++) {
    order[t] = t;
    const o = t * 9;
    minZ[t] = Math.min(positions[o + 2], positions[o + 5], positions[o + 8]);
    maxTriZ[t] = Math.max(positions[o + 2], positions[o + 5], positions[o + 8]);
  }
  order.sort((a, b) => minZ[a] - minZ[b]);

  let openLoops = 0;
  let cursor = 0;
  let active: number[] = [];
  const layers: Layer[] = [];
  const infillRegions: Loop[][] = [];

  heights.forEach((info, index) => {
    const sliceZ = info.z - info.height / 2;
    while (cursor < triCount && minZ[order[cursor]] <= sliceZ) {
      active.push(order[cursor]);
      cursor++;
    }
    active = active.filter((t) => maxTriZ[t] >= sliceZ);

    const segments = sliceTriangles(positions, sliceZ, active);
    const chained = chainSegments(segments);
    openLoops += chained.open;
    const loops = chained.loops
      .map((loop) => simplifyLoop(loop))
      .filter(
        (loop) => loop.length >= 3 && Math.abs(signedArea(loop)) > w * w * 0.25,
      );
    const oriented = orientLoops(loops);

    const paths: ToolPath[] = [];
    // Perímetros de dentro para fora; o externo por último fica mais bonito.
    for (let k = settings.perimeters - 1; k >= 0; k--) {
      const ring: ToolPath[] = [];
      for (const { loop } of oriented) {
        const offset = offsetLoop(loop, w / 2 + k * w);
        if (offset) {
          ring.push({
            kind: k === 0 ? 'externo' : 'perimetro',
            points: flatten(offset),
            closed: true,
          });
        }
      }
      paths.push(...orderClosedPaths(ring));
    }

    const region: Loop[] = [];
    const inset = settings.perimeters * w - 0.2 * w;
    for (const { loop } of oriented) {
      const offset = inset > 0 ? offsetLoop(loop, inset) : loop;
      if (offset) region.push(offset);
    }
    infillRegions.push(region);
    layers.push({ z: info.z, height: info.height, paths });
    onProgress?.(((index + 1) / heights.length) * 0.6);
  });

  // Preenchimento: usa as camadas vizinhas para descobrir onde a peça
  // precisa de superfície sólida (topo e base).
  const angles = [Math.PI / 4, -Math.PI / 4];
  const scans = new Map<string, Map<number, Intervals>>();
  const scanOf = (layer: number, angleIndex: number) => {
    const key = `${layer}:${angleIndex}`;
    let scan = scans.get(key);
    if (!scan) {
      const rotated = infillRegions[layer].map((loop) =>
        rotateLoop(loop, -angles[angleIndex]),
      );
      scan = scanLoops(rotated, w);
      scans.set(key, scan);
    }
    return scan;
  };

  const sparseStep =
    settings.infillPercent > 0
      ? Math.max(1, Math.round(100 / settings.infillPercent))
      : 0;

  for (let i = 0; i < layers.length; i++) {
    const angleIndex = i % 2;
    const own = scanOf(i, angleIndex);
    const lines: { solid: Intervals; sparse: Intervals; k: number }[] = [];
    const ks = [...own.keys()].sort((a, b) => a - b);
    for (const k of ks) {
      const mine = own.get(k) ?? [];
      let common: Intervals = mine;
      for (
        let j = i - settings.bottomLayers;
        j <= i + settings.topLayers && common.length;
        j++
      ) {
        if (j === i) continue;
        if (j < 0 || j >= layers.length) {
          common = [];
          break;
        }
        common = intersectIntervals(common, scanOf(j, angleIndex).get(k) ?? []);
      }
      const solid = subtractIntervals(mine, common);
      const sparse =
        sparseStep && ((k % sparseStep) + sparseStep) % sparseStep === 0
          ? common
          : [];
      if (solid.length || sparse.length) lines.push({ solid, sparse, k });
    }

    const back = angles[angleIndex];
    const c = Math.cos(back);
    const s = Math.sin(back);
    const toWorld = (x: number, y: number) => [x * c - y * s, x * s + y * c];
    let flip = false;
    for (const line of lines) {
      const y = line.k * w;
      const pieces: { a: number; b: number; kind: PathKind }[] = [];
      for (let p = 0; p < line.solid.length; p += 2) {
        pieces.push({ a: line.solid[p], b: line.solid[p + 1], kind: 'solido' });
      }
      for (let p = 0; p < line.sparse.length; p += 2) {
        pieces.push({
          a: line.sparse[p],
          b: line.sparse[p + 1],
          kind: 'preenchimento',
        });
      }
      const usable = pieces.filter((piece) => piece.b - piece.a >= w * 0.5);
      usable.sort((p, q) => p.a - q.a);
      if (flip) usable.reverse();
      for (const piece of usable) {
        const [x1, y1] = toWorld(flip ? piece.b : piece.a, y);
        const [x2, y2] = toWorld(flip ? piece.a : piece.b, y);
        layers[i].paths.push({
          kind: piece.kind,
          points: [x1, y1, x2, y2],
          closed: false,
        });
      }
      if (usable.length) flip = !flip;
    }

    // Libera varreduras que não serão mais usadas.
    const stale = i - settings.bottomLayers;
    if (stale >= 0) {
      scans.delete(`${stale}:0`);
      scans.delete(`${stale}:1`);
    }
    onProgress?.(0.6 + ((i + 1) / layers.length) * 0.4);
  }

  return { layers, openLoops };
}

function flatten(loop: Loop): number[] {
  const out: number[] = [];
  for (const p of loop) out.push(p.x, p.y);
  return out;
}

/** Ordena laços pelo vizinho mais próximo e gira cada um para começar perto. */
function orderClosedPaths(paths: ToolPath[]): ToolPath[] {
  const remaining = [...paths];
  const out: ToolPath[] = [];
  let x = 0;
  let y = 0;
  while (remaining.length) {
    let bestPath = 0;
    let bestVertex = 0;
    let bestDist = Number.POSITIVE_INFINITY;
    remaining.forEach((path, index) => {
      for (let v = 0; v < path.points.length; v += 2) {
        const d = (path.points[v] - x) ** 2 + (path.points[v + 1] - y) ** 2;
        if (d < bestDist) {
          bestDist = d;
          bestPath = index;
          bestVertex = v;
        }
      }
    });
    const [path] = remaining.splice(bestPath, 1);
    const points = [
      ...path.points.slice(bestVertex),
      ...path.points.slice(0, bestVertex),
    ];
    out.push({ ...path, points });
    x = points[0];
    y = points[1];
  }
  return out;
}
