/**
 * Leitor de DXF ASCII próprio, sem dependências.
 *
 * Lê HEADER ($INSUNITS), TABLES (camadas), BLOCKS e ENTITIES e devolve tudo
 * já "achatado" em formas simples: polilinhas (arcos e curvas viram segmentos)
 * e textos. Blocos inseridos (INSERT) são expandidos com translação, escala e
 * rotação.
 */

export interface Pt {
  x: number;
  y: number;
}

export interface PathShape {
  kind: 'path';
  layer: string;
  color: string;
  points: Pt[];
  closed: boolean;
}

export type HAlign = 'left' | 'center' | 'right';
export type VAlign = 'baseline' | 'bottom' | 'middle' | 'top';

export interface TextShape {
  kind: 'text';
  layer: string;
  color: string;
  at: Pt;
  /** Altura das maiúsculas, em unidades do desenho. */
  height: number;
  /** Graus, sentido anti-horário. */
  rotation: number;
  lines: string[];
  hAlign: HAlign;
  vAlign: VAlign;
}

export type Shape = PathShape | TextShape;

export interface Layer {
  name: string;
  color: string;
  /** Camada desligada ou congelada no arquivo. */
  off: boolean;
}

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface DxfDrawing {
  shapes: Shape[];
  layers: Layer[];
  /** Código $INSUNITS do arquivo (0 = sem unidade). */
  insUnits: number;
  /** Quantidade de entidades lidas, por tipo. */
  counts: Record<string, number>;
  /** Entidades que a ferramenta não desenha, por tipo. */
  ignored: Record<string, number>;
  bounds: Bounds | null;
}

export class DxfError extends Error {}

type Group = [number, string];

interface RawEntity {
  type: string;
  groups: Group[];
  /** Só para POLYLINE: os VERTEX que vêm depois dela. */
  vertices?: Group[][];
}

interface Block {
  name: string;
  base: Pt;
  entities: RawEntity[];
}

/* ------------------------------------------------------------------ cores */

const ACI_BASE: Record<number, string> = {
  1: '#ff0000',
  2: '#ffff00',
  3: '#00ff00',
  4: '#00ffff',
  5: '#0000ff',
  6: '#ff00ff',
  7: '#000000',
  8: '#808080',
  9: '#c0c0c0',
};

const hex = (n: number) =>
  Math.round(Math.max(0, Math.min(255, n)))
    .toString(16)
    .padStart(2, '0');

const rgbHex = (r: number, g: number, b: number) =>
  `#${hex(r)}${hex(g)}${hex(b)}`;

/**
 * Cor do índice AutoCAD (ACI) em hexadecimal. A cor 7 (branco/preto) vira
 * preto, já que a saída é papel branco. Índices 10–249 são aproximados.
 */
export function aciToHex(aci: number): string {
  const index = Math.abs(Math.trunc(aci));
  if (ACI_BASE[index]) return ACI_BASE[index];
  if (index >= 250 && index <= 255) {
    const v = 51 + ((index - 250) * (255 - 51)) / 5;
    return rgbHex(v * 0.8, v * 0.8, v * 0.8);
  }
  if (index >= 10 && index <= 249) {
    const hue = Math.floor((index - 10) / 10) * 15;
    const step = index % 10;
    const light = [0.5, 0.75, 0.4, 0.65, 0.3, 0.5, 0.2, 0.35, 0.15, 0.25][step];
    const sat = step % 2 === 0 ? 1 : 0.5;
    return hslHex(hue, sat, light);
  }
  return '#000000';
}

function hslHex(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] =
    h < 60
      ? [c, x, 0]
      : h < 120
        ? [x, c, 0]
        : h < 180
          ? [0, c, x]
          : h < 240
            ? [0, x, c]
            : h < 300
              ? [x, 0, c]
              : [c, 0, x];
  return rgbHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

/* --------------------------------------------------------------- unidades */

/** Fator de conversão de cada código $INSUNITS para milímetros. */
const INSUNITS_TO_MM: Record<number, number> = {
  1: 25.4,
  2: 304.8,
  3: 1_609_344,
  4: 1,
  5: 10,
  6: 1000,
  7: 1_000_000,
  8: 0.0000254,
  9: 0.0254,
  10: 914.4,
  11: 1e-7,
  12: 1e-6,
  13: 0.001,
  14: 100,
  15: 10_000,
  16: 100_000,
};

export const INSUNITS_LABEL: Record<number, string> = {
  0: 'sem unidade',
  1: 'polegadas',
  2: 'pés',
  3: 'milhas',
  4: 'milímetros',
  5: 'centímetros',
  6: 'metros',
  7: 'quilômetros',
  8: 'micropolegadas',
  9: 'milésimos de polegada',
  10: 'jardas',
  11: 'ångströms',
  12: 'nanômetros',
  13: 'micrômetros',
  14: 'decímetros',
  15: 'decâmetros',
  16: 'hectômetros',
};

/** Milímetros por unidade do desenho. Sem unidade (0) ou desconhecida = mm. */
export const unitsToMm = (insUnits: number): number =>
  INSUNITS_TO_MM[insUnits] ?? 1;

/* ----------------------------------------------------------------- leitura */

/** Decodifica os bytes como UTF-8 e, se falhar, como Windows-1252 (DXF antigo). */
export function decodeDxf(bytes: Uint8Array): string {
  const head = new TextDecoder('latin1').decode(bytes.slice(0, 32));
  if (head.startsWith('AutoCAD Binary DXF')) {
    throw new DxfError(
      'Este é um DXF binário. Exporte de novo como DXF ASCII (texto).',
    );
  }
  if (/^AC10\d\d/.test(head)) {
    throw new DxfError(
      'Este arquivo é um DWG, não um DXF. Abra no seu programa de CAD e use "Salvar como > DXF".',
    );
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

function toGroups(text: string): Group[] {
  const lines = text.split(/\r\n|\r|\n/);
  const groups: Group[] = [];
  for (let i = 0; i + 1 < lines.length; i += 2) {
    const code = Number.parseInt(lines[i].trim(), 10);
    if (Number.isNaN(code)) {
      if (lines[i].trim() === '' && i === lines.length - 2) break;
      throw new DxfError(
        `Arquivo DXF inválido perto da linha ${i + 1}: código de grupo esperado.`,
      );
    }
    const value = lines[i + 1].trim();
    groups.push([code, value]);
    if (code === 0 && value === 'EOF') break;
  }
  return groups;
}

const num = (groups: Group[], code: number, fallback = 0): number => {
  for (const [c, v] of groups) {
    if (c === code) {
      const n = Number.parseFloat(v);
      return Number.isFinite(n) ? n : fallback;
    }
  }
  return fallback;
};

const has = (groups: Group[], code: number) => groups.some(([c]) => c === code);

const str = (groups: Group[], code: number, fallback = ''): string => {
  for (const [c, v] of groups) if (c === code) return v;
  return fallback;
};

/** Divide os grupos em entidades (cada uma começa em um código 0). */
function splitEntities(groups: Group[]): RawEntity[] {
  const result: RawEntity[] = [];
  let current: RawEntity | null = null;
  let polyline: RawEntity | null = null;
  for (const group of groups) {
    if (group[0] === 0) {
      const type = group[1].toUpperCase();
      if (polyline && type === 'VERTEX') {
        current = { type, groups: [] };
        polyline.vertices?.push(current.groups);
        continue;
      }
      if (polyline && type === 'SEQEND') {
        polyline = null;
        current = { type, groups: [] };
        continue;
      }
      polyline = null;
      current = { type, groups: [] };
      if (type === 'POLYLINE') {
        current.vertices = [];
        polyline = current;
      }
      result.push(current);
      continue;
    }
    current?.groups.push(group);
  }
  return result;
}

interface Section {
  name: string;
  groups: Group[];
}

function splitSections(groups: Group[]): Section[] {
  const sections: Section[] = [];
  let current: Section | null = null;
  for (let i = 0; i < groups.length; i++) {
    const [code, value] = groups[i];
    if (code === 0 && value === 'SECTION') {
      const next = groups[i + 1];
      current = {
        name: next?.[0] === 2 ? next[1].toUpperCase() : '',
        groups: [],
      };
      sections.push(current);
      i += 1;
      continue;
    }
    if (code === 0 && value === 'ENDSEC') {
      current = null;
      continue;
    }
    if (code === 0 && value === 'EOF') break;
    current?.groups.push(groups[i]);
  }
  return sections;
}

function readHeaderUnits(groups: Group[]): number {
  for (let i = 0; i < groups.length; i++) {
    if (groups[i][0] === 9 && groups[i][1] === '$INSUNITS') {
      const next = groups[i + 1];
      if (next && next[0] === 70) return Number.parseInt(next[1], 10) || 0;
    }
  }
  return 0;
}

function trueColor(groups: Group[]): string | null {
  if (!has(groups, 420)) return null;
  const v = num(groups, 420);
  return rgbHex((v >> 16) & 255, (v >> 8) & 255, v & 255);
}

function readLayers(groups: Group[]): Layer[] {
  const layers: Layer[] = [];
  for (const entity of splitEntities(groups)) {
    if (entity.type !== 'LAYER') continue;
    const g = entity.groups;
    const aci = num(g, 62, 7);
    const flags = num(g, 70, 0);
    layers.push({
      name: str(g, 2, '0'),
      color: trueColor(g) ?? aciToHex(aci),
      off: aci < 0 || (flags & 1) === 1,
    });
  }
  return layers;
}

function readBlocks(groups: Group[]): Map<string, Block> {
  const blocks = new Map<string, Block>();
  let current: Block | null = null;
  for (const entity of splitEntities(groups)) {
    if (entity.type === 'BLOCK') {
      current = {
        name: str(entity.groups, 2),
        base: { x: num(entity.groups, 10), y: num(entity.groups, 20) },
        entities: [],
      };
      blocks.set(current.name, current);
    } else if (entity.type === 'ENDBLK') {
      current = null;
    } else {
      current?.entities.push(entity);
    }
  }
  return blocks;
}

/* ------------------------------------------------------------- geometria */

const DEG = Math.PI / 180;

/** Quantos segmentos usar para um arco de `sweep` radianos. */
const segmentsFor = (sweep: number) =>
  Math.max(4, Math.ceil((Math.abs(sweep) / (2 * Math.PI)) * 96));

/** Pontos de um arco (ângulos em radianos, anti-horário de `a0` por `sweep`). */
export function arcPoints(
  center: Pt,
  radius: number,
  a0: number,
  sweep: number,
): Pt[] {
  const n = segmentsFor(sweep);
  const points: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + (sweep * i) / n;
    points.push({
      x: center.x + radius * Math.cos(a),
      y: center.y + radius * Math.sin(a),
    });
  }
  return points;
}

/**
 * Pontos intermediários do arco definido por um "bulge" entre p1 e p2
 * (bulge = tan(ângulo incluído / 4); positivo = anti-horário). Inclui p1 e p2.
 */
export function bulgePoints(p1: Pt, p2: Pt, bulge: number): Pt[] {
  if (!bulge || (p1.x === p2.x && p1.y === p2.y)) return [p1, p2];
  const c = (1 / bulge - bulge) / 2;
  const center = {
    x: (p1.x + p2.x) / 2 - (c * (p2.y - p1.y)) / 2,
    y: (p1.y + p2.y) / 2 + (c * (p2.x - p1.x)) / 2,
  };
  const radius = Math.hypot(p1.x - center.x, p1.y - center.y);
  const a0 = Math.atan2(p1.y - center.y, p1.x - center.x);
  const sweep = 4 * Math.atan(bulge);
  const points = arcPoints(center, radius, a0, sweep);
  points[0] = p1;
  points[points.length - 1] = p2;
  return points;
}

interface Vertex extends Pt {
  bulge: number;
}

function polylineFromVertices(vertices: Vertex[], closed: boolean): Pt[] {
  const points: Pt[] = [];
  const count = vertices.length;
  const segments = closed ? count : count - 1;
  if (count === 1) return [{ x: vertices[0].x, y: vertices[0].y }];
  for (let i = 0; i < segments; i++) {
    const a = vertices[i];
    const b = vertices[(i + 1) % count];
    const part = bulgePoints(a, b, a.bulge);
    if (points.length) part.shift();
    for (const p of part) points.push({ x: p.x, y: p.y });
  }
  if (closed && points.length > 1) points.pop();
  return points;
}

/** B-spline racional avaliada pelo algoritmo de De Boor. */
export function splinePoints(
  degree: number,
  knots: number[],
  control: Pt[],
  weights: number[] = [],
): Pt[] {
  const n = control.length;
  if (n < 2) return control.slice();
  const p = Math.min(degree, n - 1);
  const k =
    knots.length === n + p + 1
      ? knots
      : [
          ...Array(p + 1).fill(0),
          ...Array.from({ length: n - p - 1 }, (_, i) => (i + 1) / (n - p)),
          ...Array(p + 1).fill(1),
        ];
  const w = control.map((_, i) => weights[i] ?? 1);
  const t0 = k[p];
  const t1 = k[n];
  const steps = Math.max(16, n * 8);
  const points: Pt[] = [];
  for (let s = 0; s <= steps; s++) {
    const t = s === steps ? t1 : t0 + ((t1 - t0) * s) / steps;
    let span = p;
    while (span < n - 1 && t >= k[span + 1]) span++;
    const d = Array.from({ length: p + 1 }, (_, j) => {
      const c = control[span - p + j];
      const wj = w[span - p + j];
      return [c.x * wj, c.y * wj, wj];
    });
    for (let r = 1; r <= p; r++) {
      for (let j = p; j >= r; j--) {
        const i = span - p + j;
        const denom = k[i + p - r + 1] - k[i];
        const alpha = denom === 0 ? 0 : (t - k[i]) / denom;
        for (let c = 0; c < 3; c++) {
          d[j][c] = (1 - alpha) * d[j - 1][c] + alpha * d[j][c];
        }
      }
    }
    const [x, y, wt] = d[p];
    points.push({ x: x / wt, y: y / wt });
  }
  return points;
}

/* ------------------------------------------------------------ texto MTEXT */

const SPECIAL: Record<string, string> = { c: 'Ø', d: '°', p: '±', '%': '%' };

/** Troca os códigos %%c, %%d, %%p e remove %%u/%%o (sublinhado/sobrelinha). */
export function decodeSpecials(text: string): string {
  return text
    .replace(/%%([cdp%])/gi, (_, c: string) => SPECIAL[c.toLowerCase()])
    .replace(/%%[uo]/gi, '')
    .replace(/\\U\+([0-9a-f]{4})/gi, (_, h: string) =>
      String.fromCharCode(Number.parseInt(h, 16)),
    );
}

/** Remove a formatação do MTEXT e devolve as linhas de texto. */
export function stripMtext(raw: string): string[] {
  let text = decodeSpecials(raw);
  text = text
    .replace(/\\P/g, '\n')
    .replace(/\\~/g, ' ')
    .replace(/\\S([^;]*?)[#^/]([^;]*?);/g, '$1/$2')
    .replace(/\\[ACcFfHhQTWpa][^;]*;/g, '')
    .replace(/\\[LlOoKkNX]/g, '')
    .replace(/\\([\\{}])/g, '\uE000$1')
    .replace(/[{}]/g, '')
    .replace(/\uE000/g, '');
  return text.split('\n');
}

/* ----------------------------------------------------------- transformação */

interface Transform {
  /** Aplica a transformação a um ponto. */
  apply: (p: Pt) => Pt;
  rotation: number;
  scaleY: number;
  layer: string | null;
  color: string | null;
}

const IDENTITY: Transform = {
  apply: (p) => p,
  rotation: 0,
  scaleY: 1,
  layer: null,
  color: null,
};

const MTEXT_ATTACH: [HAlign, VAlign][] = [
  ['left', 'top'],
  ['center', 'top'],
  ['right', 'top'],
  ['left', 'middle'],
  ['center', 'middle'],
  ['right', 'middle'],
  ['left', 'bottom'],
  ['center', 'bottom'],
  ['right', 'bottom'],
];

interface Context {
  layers: Map<string, Layer>;
  blocks: Map<string, Block>;
  counts: Record<string, number>;
  ignored: Record<string, number>;
  shapes: Shape[];
}

const bump = (record: Record<string, number>, key: string) => {
  record[key] = (record[key] ?? 0) + 1;
};

function emitEntity(
  entity: RawEntity,
  ctx: Context,
  tf: Transform,
  depth: number,
) {
  const g = entity.groups;
  const type = entity.type;

  if (type === 'ATTDEF' || type === 'SEQEND' || type === 'ENDBLK') return;
  // Entidades do espaço de papel (layouts) ficam de fora.
  if (num(g, 67) === 1) {
    bump(ctx.ignored, `${type} (espaço de papel)`);
    return;
  }

  let layerName = str(g, 8, '0');
  if (layerName === '0' && tf.layer) layerName = tf.layer;
  const layer = ctx.layers.get(layerName);
  if (layer?.off) {
    bump(ctx.ignored, `${type} (camada desligada)`);
    return;
  }

  const aci = has(g, 62) ? num(g, 62) : 256;
  const color =
    trueColor(g) ??
    (aci === 0
      ? (tf.color ?? '#000000')
      : aci === 256
        ? (layer?.color ?? tf.color ?? '#000000')
        : aciToHex(aci));

  // Eixo de extrusão invertido (0,0,-1) espelha as coordenadas em X.
  const mirror = num(g, 230, 1) < 0;
  const ocs = (p: Pt): Pt => (mirror ? { x: -p.x, y: p.y } : p);

  const path = (points: Pt[], closed: boolean) => {
    if (!points.length) return;
    ctx.shapes.push({
      kind: 'path',
      layer: layerName,
      color,
      closed,
      points: points.map((p) => tf.apply(ocs(p))),
    });
  };

  const text = (
    at: Pt,
    height: number,
    rotation: number,
    lines: string[],
    hAlign: HAlign,
    vAlign: VAlign,
  ) => {
    if (!lines.some((l) => l.trim())) return;
    ctx.shapes.push({
      kind: 'text',
      layer: layerName,
      color,
      at: tf.apply(ocs(at)),
      height: height * Math.abs(tf.scaleY),
      rotation: (mirror ? 180 - rotation : rotation) + tf.rotation,
      lines,
      hAlign,
      vAlign,
    });
  };

  const p10 = (): Pt => ({ x: num(g, 10), y: num(g, 20) });

  switch (type) {
    case 'LINE':
      bump(ctx.counts, type);
      path([p10(), { x: num(g, 11), y: num(g, 21) }], false);
      return;
    case 'POINT':
      bump(ctx.counts, type);
      return;
    case 'CIRCLE': {
      bump(ctx.counts, type);
      const pts = arcPoints(p10(), num(g, 40), 0, 2 * Math.PI);
      pts.pop();
      path(pts, true);
      return;
    }
    case 'ARC': {
      bump(ctx.counts, type);
      const start = num(g, 50) * DEG;
      let end = num(g, 51) * DEG;
      while (end <= start) end += 2 * Math.PI;
      path(arcPoints(p10(), num(g, 40), start, end - start), false);
      return;
    }
    case 'ELLIPSE': {
      bump(ctx.counts, type);
      const c = p10();
      const major = { x: num(g, 11), y: num(g, 21) };
      const ratio = num(g, 40, 1);
      const minor = { x: -major.y * ratio, y: major.x * ratio };
      const t0 = num(g, 41, 0);
      let t1 = num(g, 42, 2 * Math.PI);
      while (t1 <= t0) t1 += 2 * Math.PI;
      const full = Math.abs(t1 - t0 - 2 * Math.PI) < 1e-6;
      const n = segmentsFor(t1 - t0);
      const pts: Pt[] = [];
      for (let i = 0; i <= n; i++) {
        const t = t0 + ((t1 - t0) * i) / n;
        pts.push({
          x: c.x + major.x * Math.cos(t) + minor.x * Math.sin(t),
          y: c.y + major.y * Math.cos(t) + minor.y * Math.sin(t),
        });
      }
      if (full) pts.pop();
      path(pts, full);
      return;
    }
    case 'LWPOLYLINE': {
      bump(ctx.counts, type);
      const vertices: Vertex[] = [];
      for (const [code, value] of g) {
        const v = Number.parseFloat(value);
        if (code === 10) vertices.push({ x: v, y: 0, bulge: 0 });
        else if (code === 20 && vertices.length)
          vertices[vertices.length - 1].y = v;
        else if (code === 42 && vertices.length)
          vertices[vertices.length - 1].bulge = v;
      }
      const closed = (num(g, 70) & 1) === 1;
      path(polylineFromVertices(vertices, closed), closed);
      return;
    }
    case 'POLYLINE': {
      const flags = num(g, 70);
      if (flags & (16 | 64)) {
        bump(ctx.ignored, 'POLYLINE (malha 3D)');
        return;
      }
      bump(ctx.counts, type);
      const vertices: Vertex[] = (entity.vertices ?? [])
        .filter((v) => (num(v, 70) & (16 | 128)) === 0)
        .map((v) => ({ x: num(v, 10), y: num(v, 20), bulge: num(v, 42) }));
      const closed = (flags & 1) === 1;
      path(polylineFromVertices(vertices, closed), closed);
      return;
    }
    case 'SPLINE': {
      bump(ctx.counts, type);
      const knots: number[] = [];
      const weights: number[] = [];
      const control: Pt[] = [];
      const fit: Pt[] = [];
      for (const [code, value] of g) {
        const v = Number.parseFloat(value);
        if (code === 40) knots.push(v);
        else if (code === 41) weights.push(v);
        else if (code === 10) control.push({ x: v, y: 0 });
        else if (code === 20 && control.length)
          control[control.length - 1].y = v;
        else if (code === 11) fit.push({ x: v, y: 0 });
        else if (code === 21 && fit.length) fit[fit.length - 1].y = v;
      }
      const closed = (num(g, 70) & 1) === 1;
      const pts =
        control.length >= 2
          ? splinePoints(num(g, 71, 3), knots, control, weights)
          : fit;
      path(pts, closed);
      return;
    }
    case 'TEXT':
    case 'ATTRIB': {
      bump(ctx.counts, type);
      const h72 = num(g, 72);
      const v73 = num(g, 73);
      const aligned =
        (h72 !== 0 || v73 !== 0) && h72 !== 3 && h72 !== 5 && has(g, 11);
      const at = aligned ? { x: num(g, 11), y: num(g, 21) } : p10();
      const hAlign: HAlign =
        h72 === 1 || h72 === 4 ? 'center' : h72 === 2 ? 'right' : 'left';
      const vAlign: VAlign =
        h72 === 4
          ? 'middle'
          : ((['baseline', 'bottom', 'middle', 'top'] as VAlign[])[v73] ??
            'baseline');
      text(
        at,
        num(g, 40, 1),
        num(g, 50),
        [decodeSpecials(str(g, 1))],
        hAlign,
        vAlign,
      );
      return;
    }
    case 'MTEXT': {
      bump(ctx.counts, type);
      const raw =
        g
          .filter(([c]) => c === 3)
          .map(([, v]) => v)
          .join('') + str(g, 1);
      let rotation = num(g, 50);
      if (has(g, 11)) rotation = Math.atan2(num(g, 21), num(g, 11)) / DEG;
      const [hAlign, vAlign] =
        MTEXT_ATTACH[num(g, 71, 1) - 1] ?? MTEXT_ATTACH[0];
      text(p10(), num(g, 40, 1), rotation, stripMtext(raw), hAlign, vAlign);
      return;
    }
    case 'INSERT': {
      bump(ctx.counts, type);
      const block = ctx.blocks.get(str(g, 2));
      if (!block || depth > 8) {
        bump(ctx.ignored, 'INSERT (bloco não encontrado)');
        return;
      }
      const ins = ocs(p10());
      const sx = num(g, 41, 1);
      const sy = num(g, 42, 1);
      const rot = num(g, 50) * DEG;
      const cols = Math.max(1, num(g, 70, 1));
      const rows = Math.max(1, num(g, 71, 1));
      const colGap = num(g, 44);
      const rowGap = num(g, 45);
      const cos = Math.cos(rot);
      const sin = Math.sin(rot);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const ox = c * colGap;
          const oy = r * rowGap;
          const local = (p: Pt): Pt => {
            const x = (p.x - block.base.x) * sx + ox;
            const y = (p.y - block.base.y) * sy + oy;
            return {
              x: ins.x + x * cos - y * sin,
              y: ins.y + x * sin + y * cos,
            };
          };
          const child: Transform = {
            apply: (p) => tf.apply(local(p)),
            rotation: tf.rotation + num(g, 50),
            scaleY: tf.scaleY * sy,
            layer: layerName,
            color,
          };
          for (const e of block.entities) emitEntity(e, ctx, child, depth + 1);
        }
      }
      return;
    }
    default:
      bump(ctx.ignored, type);
  }
}

/** Retângulo que envolve todas as formas (textos de modo aproximado). */
export function computeBounds(shapes: Shape[]): Bounds | null {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const add = (p: Pt) => {
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return;
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  };
  for (const s of shapes) {
    if (s.kind === 'path') {
      for (const p of s.points) add(p);
    } else {
      add(s.at);
      const width = Math.max(...s.lines.map((l) => l.length)) * s.height * 0.75;
      const a = s.rotation * DEG;
      add({ x: s.at.x + width * Math.cos(a), y: s.at.y + width * Math.sin(a) });
    }
  }
  if (minX === Infinity) return null;
  return { minX, minY, maxX, maxY };
}

/** Lê o texto de um DXF ASCII e devolve as formas prontas para desenhar. */
export function parseDxf(text: string): DxfDrawing {
  const groups = toGroups(text);
  const sections = splitSections(groups);
  if (!sections.length) {
    throw new DxfError('Não encontrei seções de DXF neste arquivo.');
  }
  const header = sections.find((s) => s.name === 'HEADER');
  const tables = sections.find((s) => s.name === 'TABLES');
  const blocksSection = sections.find((s) => s.name === 'BLOCKS');
  const entitiesSection = sections.find((s) => s.name === 'ENTITIES');

  const layerList = tables ? readLayers(tables.groups) : [];
  const ctx: Context = {
    layers: new Map(layerList.map((l) => [l.name, l])),
    blocks: blocksSection ? readBlocks(blocksSection.groups) : new Map(),
    counts: {},
    ignored: {},
    shapes: [],
  };

  for (const entity of splitEntities(entitiesSection?.groups ?? [])) {
    emitEntity(entity, ctx, IDENTITY, 0);
  }

  // Camadas usadas mas sem definição na tabela.
  for (const s of ctx.shapes) {
    if (!ctx.layers.has(s.layer)) {
      const layer = { name: s.layer, color: '#000000', off: false };
      ctx.layers.set(s.layer, layer);
      layerList.push(layer);
    }
  }
  const used = new Set(ctx.shapes.map((s) => s.layer));

  return {
    shapes: ctx.shapes,
    layers: layerList.filter((l) => used.has(l.name)),
    insUnits: header ? readHeaderUnits(header.groups) : 0,
    counts: ctx.counts,
    ignored: ctx.ignored,
    bounds: computeBounds(ctx.shapes),
  };
}
