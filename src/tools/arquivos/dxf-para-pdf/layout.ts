import type { Bounds, Shape } from './dxf';

export type PaperSize = 'A4' | 'A3';
export type Orientation = 'retrato' | 'paisagem';
export type ScaleMode = 'ajustar' | 'escala';

/** Dimensões em mm, em retrato. */
export const PAPER: Record<PaperSize, { w: number; h: number }> = {
  A4: { w: 210, h: 297 },
  A3: { w: 297, h: 420 },
};

/** Escalas usuais de desenho técnico (1:N). */
export const STANDARD_SCALES = [
  1, 2, 2.5, 5, 10, 20, 25, 50, 75, 100, 125, 200, 250, 500, 1000, 2000, 2500,
  5000, 10000, 20000, 25000, 50000, 100000,
];

export interface LayoutInput {
  /** Extensão do desenho em mm reais. */
  drawingW: number;
  drawingH: number;
  paper: PaperSize;
  orientation: Orientation;
  marginMm: number;
  mode: ScaleMode;
  /** N da escala 1:N (só no modo "escala"). */
  scaleN: number;
}

export interface Layout {
  pageW: number;
  pageH: number;
  /** mm no papel por mm real do desenho. */
  scale: number;
  /** Escala equivalente 1:N. */
  scaleN: number;
  /** Canto inferior esquerdo do desenho no papel (mm, origem embaixo). */
  offsetX: number;
  offsetY: number;
  drawnW: number;
  drawnH: number;
  fits: boolean;
}

export function pageSize(paper: PaperSize, orientation: Orientation) {
  const { w, h } = PAPER[paper];
  return orientation === 'retrato' ? { w, h } : { w: h, h: w };
}

/** Calcula escala e posição do desenho (centralizado na área útil). */
export function computeLayout(input: LayoutInput): Layout {
  const { w: pageW, h: pageH } = pageSize(input.paper, input.orientation);
  const margin = Math.max(
    0,
    Math.min(input.marginMm, Math.min(pageW, pageH) / 2 - 1),
  );
  const areaW = pageW - 2 * margin;
  const areaH = pageH - 2 * margin;
  const dw = Math.max(input.drawingW, 1e-9);
  const dh = Math.max(input.drawingH, 1e-9);

  const scale =
    input.mode === 'ajustar'
      ? Math.min(
          input.drawingW > 0 ? areaW / dw : Infinity,
          input.drawingH > 0 ? areaH / dh : Infinity,
          1e9,
        )
      : 1 / (input.scaleN > 0 ? input.scaleN : 1);

  const drawnW = input.drawingW * scale;
  const drawnH = input.drawingH * scale;
  const tolerance = 1e-6;
  return {
    pageW,
    pageH,
    scale,
    scaleN: 1 / scale,
    offsetX: (pageW - drawnW) / 2,
    offsetY: (pageH - drawnH) / 2,
    drawnW,
    drawnH,
    fits: drawnW <= areaW + tolerance && drawnH <= areaH + tolerance,
  };
}

/** Menor escala usual 1:N em que o desenho cabe na área útil. */
export function suggestScale(
  input: Omit<LayoutInput, 'mode' | 'scaleN'>,
): number | null {
  for (const n of STANDARD_SCALES) {
    if (computeLayout({ ...input, mode: 'escala', scaleN: n }).fits) return n;
  }
  return null;
}

export interface ColoredPath {
  color: string;
  /** Lista de polilinhas; cada uma é uma lista plana [x0, y0, x1, y1, …]. */
  paths: { coords: number[]; closed: boolean }[];
}

/**
 * Agrupa os caminhos por cor (um traço por cor deixa SVG e PDF leves).
 * Se `black` for verdadeiro, tudo sai em preto.
 */
export function groupPaths(
  shapes: Shape[],
  black: boolean,
  hiddenLayers: Set<string> = new Set(),
): ColoredPath[] {
  const byColor = new Map<string, ColoredPath>();
  for (const s of shapes) {
    if (s.kind !== 'path' || hiddenLayers.has(s.layer)) continue;
    const color = black ? '#000000' : s.color;
    let group = byColor.get(color);
    if (!group) {
      group = { color, paths: [] };
      byColor.set(color, group);
    }
    const coords: number[] = [];
    for (const p of s.points) coords.push(p.x, p.y);
    group.paths.push({ coords, closed: s.closed });
  }
  return [...byColor.values()];
}

/** Monta o atributo `d` de SVG (coordenadas do desenho, Y para cima). */
export function svgPathData(group: ColoredPath): string {
  const parts: string[] = [];
  const f = (n: number) => Number(n.toFixed(4));
  for (const { coords, closed } of group.paths) {
    if (coords.length < 2) continue;
    parts.push(`M${f(coords[0])} ${f(coords[1])}`);
    if (coords.length === 2) {
      parts.push(`L${f(coords[0])} ${f(coords[1])}`);
      continue;
    }
    for (let i = 2; i < coords.length; i += 2) {
      parts.push(`L${f(coords[i])} ${f(coords[i + 1])}`);
    }
    if (closed) parts.push('Z');
  }
  return parts.join('');
}

export const hexToRgb = (color: string): [number, number, number] => {
  const n = Number.parseInt(color.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

/** Mantém só caracteres que a fonte Helvetica padrão do PDF consegue escrever. */
export function toWinAnsi(text: string): string {
  const extra = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
  let out = '';
  for (const ch of text.normalize('NFC')) {
    const code = ch.codePointAt(0) ?? 0;
    if ((code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0xff)) {
      out += ch;
    } else if (extra.includes(ch)) {
      out += ch;
    } else if (ch === '\t') {
      out += ' ';
    } else {
      out += '?';
    }
  }
  return out;
}

export const boundsSize = (b: Bounds | null) =>
  b ? { w: b.maxX - b.minX, h: b.maxY - b.minY } : { w: 0, h: 0 };
