/** Geometria 2D do fatiador: corte por plano, laços, offset e linhas de varredura. */

export interface Point {
  x: number;
  y: number;
}

/** Laço fechado (o último ponto NÃO repete o primeiro). */
export type Loop = Point[];

/** Intervalos ordenados e disjuntos em uma linha: [a0, b0, a1, b1, ...]. */
export type Intervals = number[];

/**
 * Corta os triângulos pelo plano Z = z. Retorna segmentos planos
 * [x1, y1, x2, y2, ...]. Um vértice com z exatamente no plano conta como
 * "acima", o que evita casos degenerados.
 */
export function sliceTriangles(
  positions: Float32Array,
  z: number,
  candidates?: ArrayLike<number>,
): number[] {
  const out: number[] = [];
  const total = candidates ? candidates.length : positions.length / 9;
  const hits: number[] = [];
  for (let n = 0; n < total; n++) {
    const t = candidates ? candidates[n] : n;
    const o = t * 9;
    const za = positions[o + 2];
    const zb = positions[o + 5];
    const zc = positions[o + 8];
    const ba = za < z;
    const bb = zb < z;
    const bc = zc < z;
    if (ba === bb && bb === bc) continue;
    hits.length = 0;
    if (ba !== bb) edgePoint(positions, o, o + 3, z, hits);
    if (bb !== bc) edgePoint(positions, o + 3, o + 6, z, hits);
    if (bc !== ba) edgePoint(positions, o + 6, o, z, hits);
    // Vértice tocando o plano com os outros dois abaixo gera segmento nulo.
    if (hits.length === 4 && (hits[0] !== hits[2] || hits[1] !== hits[3])) {
      out.push(hits[0], hits[1], hits[2], hits[3]);
    }
  }
  return out;
}

/** Interseção da aresta com o plano, sempre calculada na mesma ordem dos vértices. */
function edgePoint(
  p: Float32Array,
  i: number,
  j: number,
  z: number,
  out: number[],
) {
  let a = i;
  let b = j;
  if (
    p[a + 2] > p[b + 2] ||
    (p[a + 2] === p[b + 2] &&
      (p[a] > p[b] || (p[a] === p[b] && p[a + 1] > p[b + 1])))
  ) {
    a = j;
    b = i;
  }
  const dz = p[b + 2] - p[a + 2];
  const t = dz === 0 ? 0 : (z - p[a + 2]) / dz;
  out.push(p[a] + (p[b] - p[a]) * t, p[a + 1] + (p[b + 1] - p[a + 1]) * t);
}

/**
 * Encadeia segmentos soltos em laços fechados, casando pontas dentro de
 * `tolerance` mm. Retorna também quantos laços não fecharam (malha furada).
 */
export function chainSegments(
  segments: number[],
  tolerance = 1e-3,
): { loops: Loop[]; open: number } {
  const count = segments.length / 4;
  const used = new Uint8Array(count);
  const grid = new Map<string, number[]>();
  const key = (gx: number, gy: number) => `${gx},${gy}`;
  const cell = (v: number) => Math.round(v / tolerance);

  for (let s = 0; s < count; s++) {
    for (let end = 0; end < 2; end++) {
      const x = segments[s * 4 + end * 2];
      const y = segments[s * 4 + end * 2 + 1];
      const k = key(cell(x), cell(y));
      const list = grid.get(k);
      if (list) list.push(s * 2 + end);
      else grid.set(k, [s * 2 + end]);
    }
  }

  const findNext = (x: number, y: number): number => {
    const gx = cell(x);
    const gy = cell(y);
    let best = -1;
    let bestDist = tolerance * 1.5;
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const list = grid.get(key(gx + dx, gy + dy));
        if (!list) continue;
        for (const id of list) {
          const s = id >> 1;
          if (used[s]) continue;
          const px = segments[id * 2];
          const py = segments[id * 2 + 1];
          const d = Math.hypot(px - x, py - y);
          if (d <= bestDist) {
            bestDist = d;
            best = id;
          }
        }
      }
    }
    return best;
  };

  const loops: Loop[] = [];
  let open = 0;
  for (let s = 0; s < count; s++) {
    if (used[s]) continue;
    used[s] = 1;
    const start = { x: segments[s * 4], y: segments[s * 4 + 1] };
    const loop: Loop = [start];
    let cx = segments[s * 4 + 2];
    let cy = segments[s * 4 + 3];
    let closed = false;
    for (;;) {
      if (
        loop.length > 2 &&
        Math.hypot(cx - start.x, cy - start.y) <= tolerance * 1.5
      ) {
        closed = true;
        break;
      }
      loop.push({ x: cx, y: cy });
      const id = findNext(cx, cy);
      if (id < 0) break;
      const seg = id >> 1;
      used[seg] = 1;
      const other = id ^ 1;
      cx = segments[other * 2];
      cy = segments[other * 2 + 1];
    }
    if (!closed) {
      if (
        loop.length > 2 &&
        Math.hypot(cx - start.x, cy - start.y) <= tolerance * 1.5
      ) {
        loop.pop();
      } else {
        if (loop.length >= 3) open++;
      }
    }
    if (loop.length >= 3) loops.push(loop);
  }
  return { loops, open };
}

export function signedArea(loop: Loop): number {
  let area = 0;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    area += loop[j].x * loop[i].y - loop[i].x * loop[j].y;
  }
  return area / 2;
}

export function pointInLoop(p: Point, loop: Loop): boolean {
  let inside = false;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const a = loop[i];
    const b = loop[j];
    if (
      a.y > p.y !== b.y > p.y &&
      p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x
    ) {
      inside = !inside;
    }
  }
  return inside;
}

/** Remove pontos muito próximos e vértices quase colineares. */
export function simplifyLoop(
  loop: Loop,
  minDistance = 0.02,
  tolerance = 0.005,
): Loop {
  const spaced: Loop = [];
  for (const p of loop) {
    const last = spaced[spaced.length - 1];
    if (!last || Math.hypot(p.x - last.x, p.y - last.y) >= minDistance) {
      spaced.push(p);
    }
  }
  while (
    spaced.length > 3 &&
    Math.hypot(
      spaced[0].x - spaced[spaced.length - 1].x,
      spaced[0].y - spaced[spaced.length - 1].y,
    ) < minDistance
  ) {
    spaced.pop();
  }
  if (spaced.length < 3) return spaced;
  let current = spaced;
  let changed = true;
  while (changed && current.length > 3) {
    changed = false;
    const next: Loop = [];
    for (let i = 0; i < current.length; i++) {
      const prev = next.length ? next[next.length - 1] : current.at(-1);
      const p = current[i];
      const after = current[(i + 1) % current.length];
      if (!prev) continue;
      if (
        current.length - (i - next.length) > 3 &&
        distanceToLine(p, prev, after) < tolerance
      ) {
        changed = true;
        continue;
      }
      next.push(p);
    }
    if (next.length < 3) break;
    current = next;
  }
  return current;
}

function distanceToLine(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  if (len === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  return Math.abs(dx * (a.y - p.y) - dy * (a.x - p.x)) / len;
}

/**
 * Orienta os laços: contornos externos (profundidade par) no sentido
 * anti-horário e furos (profundidade ímpar) no horário. Assim o material
 * fica sempre à esquerda do caminho.
 */
export function orientLoops(loops: Loop[]): { loop: Loop; depth: number }[] {
  return loops.map((loop, i) => {
    let depth = 0;
    const probe = loop[0];
    for (let j = 0; j < loops.length; j++) {
      if (j !== i && pointInLoop(probe, loops[j])) depth++;
    }
    const area = signedArea(loop);
    const wantPositive = depth % 2 === 0;
    const oriented = area > 0 === wantPositive ? loop : [...loop].reverse();
    return { loop: oriented, depth };
  });
}

/**
 * Desloca o laço `distance` mm para a esquerda (para dentro do material,
 * com a orientação de `orientLoops`). Junta as arestas em quina viva com
 * limite. Retorna null se o laço colapsar.
 */
export function offsetLoop(loop: Loop, distance: number): Loop | null {
  const n = loop.length;
  if (n < 3) return null;
  const out: Loop = [];
  for (let i = 0; i < n; i++) {
    const prev = loop[(i - 1 + n) % n];
    const cur = loop[i];
    const next = loop[(i + 1) % n];
    let e1x = cur.x - prev.x;
    let e1y = cur.y - prev.y;
    let e2x = next.x - cur.x;
    let e2y = next.y - cur.y;
    const l1 = Math.hypot(e1x, e1y) || 1;
    const l2 = Math.hypot(e2x, e2y) || 1;
    e1x /= l1;
    e1y /= l1;
    e2x /= l2;
    e2y /= l2;
    const n1x = -e1y;
    const n1y = e1x;
    const n2x = -e2y;
    const n2y = e2x;
    let mx = n1x + n2x;
    let my = n1y + n2y;
    const ml = Math.hypot(mx, my);
    if (ml < 1e-9) {
      mx = n1x;
      my = n1y;
    } else {
      mx /= ml;
      my /= ml;
    }
    const cosHalf = Math.max(mx * n1x + my * n1y, 1 / 3);
    const length = distance / cosHalf;
    out.push({ x: cur.x + mx * length, y: cur.y + my * length });
  }
  const before = signedArea(loop);
  const after = signedArea(out);
  if (Math.sign(before) !== Math.sign(after)) return null;
  // Um contorno externo encolhe; um furo cresce. Se não, colapsou.
  if (distance > 0) {
    if (before > 0 && after >= before) return null;
    if (before < 0 && after >= before) return null;
  }
  if (Math.abs(after) < distance * distance * 0.5) return null;
  return out;
}

export function rotateLoop(loop: Loop, angle: number): Loop {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return loop.map((p) => ({ x: p.x * c - p.y * s, y: p.x * s + p.y * c }));
}

/**
 * Cruza os laços com todas as linhas horizontais y = k × spacing e devolve
 * os intervalos internos (regra par-ímpar) de cada k.
 */
export function scanLoops(
  loops: Loop[],
  spacing: number,
): Map<number, Intervals> {
  const buckets = new Map<number, number[]>();
  for (const loop of loops) {
    for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
      const a = loop[j];
      const b = loop[i];
      if (a.y === b.y) continue;
      const lo = Math.min(a.y, b.y);
      const hi = Math.max(a.y, b.y);
      const kStart = Math.ceil(lo / spacing);
      const kEnd = Math.ceil(hi / spacing) - 1;
      for (let k = kStart; k <= kEnd; k++) {
        const y = k * spacing;
        if (y < lo || y >= hi) continue;
        const x = a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y);
        const list = buckets.get(k);
        if (list) list.push(x);
        else buckets.set(k, [x]);
      }
    }
  }
  const result = new Map<number, Intervals>();
  for (const [k, xs] of buckets) {
    xs.sort((p, q) => p - q);
    const intervals: Intervals = [];
    for (let i = 0; i + 1 < xs.length; i += 2) {
      if (xs[i + 1] > xs[i]) intervals.push(xs[i], xs[i + 1]);
    }
    if (intervals.length) result.set(k, intervals);
  }
  return result;
}

export function intersectIntervals(a: Intervals, b: Intervals): Intervals {
  const out: Intervals = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    const lo = Math.max(a[i], b[j]);
    const hi = Math.min(a[i + 1], b[j + 1]);
    if (hi > lo) out.push(lo, hi);
    if (a[i + 1] < b[j + 1]) i += 2;
    else j += 2;
  }
  return out;
}

export function subtractIntervals(a: Intervals, b: Intervals): Intervals {
  const out: Intervals = [];
  let j = 0;
  for (let i = 0; i < a.length; i += 2) {
    let lo = a[i];
    const hi = a[i + 1];
    while (j < b.length && b[j + 1] <= lo) j += 2;
    let k = j;
    while (k < b.length && b[k] < hi) {
      if (b[k] > lo) out.push(lo, b[k]);
      lo = Math.max(lo, b[k + 1]);
      k += 2;
    }
    if (hi > lo) out.push(lo, hi);
  }
  return out;
}
