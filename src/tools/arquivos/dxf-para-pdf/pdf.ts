import type { Bounds, Shape } from './dxf';
import { groupPaths, hexToRgb, type Layout, toWinAnsi } from './layout';

const PT_PER_MM = 72 / 25.4;
/** Altura das maiúsculas da Helvetica em relação ao corpo da fonte. */
const CAP_HEIGHT = 0.718;

export interface PdfOptions {
  shapes: Shape[];
  bounds: Bounds;
  /** mm por unidade do desenho. */
  unitMm: number;
  layout: Layout;
  black: boolean;
  lineWidthMm: number;
  hiddenLayers: Set<string>;
  title: string;
}

/** Gera o PDF vetorial com pdf-lib (carregada só quando precisa). */
export async function buildPdf(options: PdfOptions): Promise<Uint8Array> {
  const {
    PDFDocument,
    StandardFonts,
    rgb,
    degrees,
    pushGraphicsState,
    popGraphicsState,
    setStrokingRgbColor,
    setLineWidth,
    setLineCap,
    setLineJoin,
    moveTo,
    lineTo,
    closePath,
    stroke,
    LineCapStyle,
    LineJoinStyle,
  } = await import('pdf-lib');

  const { shapes, bounds, unitMm, layout, black, lineWidthMm, hiddenLayers } =
    options;
  const doc = await PDFDocument.create();
  doc.setTitle(options.title);
  doc.setCreator('ferramentas.lauraesteves.com');
  const page = doc.addPage([
    layout.pageW * PT_PER_MM,
    layout.pageH * PT_PER_MM,
  ]);
  const k = unitMm * layout.scale;
  const px = (x: number) =>
    (layout.offsetX + (x - bounds.minX) * k) * PT_PER_MM;
  const py = (y: number) =>
    (layout.offsetY + (y - bounds.minY) * k) * PT_PER_MM;

  for (const group of groupPaths(shapes, black, hiddenLayers)) {
    const [r, g, b] = hexToRgb(group.color);
    const ops = [
      pushGraphicsState(),
      setStrokingRgbColor(r, g, b),
      setLineWidth(lineWidthMm * PT_PER_MM),
      setLineCap(LineCapStyle.Round),
      setLineJoin(LineJoinStyle.Round),
    ];
    for (const { coords, closed } of group.paths) {
      if (coords.length < 2) continue;
      ops.push(moveTo(px(coords[0]), py(coords[1])));
      if (coords.length === 2) ops.push(lineTo(px(coords[0]), py(coords[1])));
      for (let i = 2; i < coords.length; i += 2) {
        ops.push(lineTo(px(coords[i]), py(coords[i + 1])));
      }
      if (closed) ops.push(closePath());
    }
    ops.push(stroke(), popGraphicsState());
    page.pushOperators(...ops);
  }

  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (const s of shapes) {
    if (s.kind !== 'text' || hiddenLayers.has(s.layer)) continue;
    const capPt = s.height * k * PT_PER_MM;
    if (capPt < 0.5) continue;
    const size = capPt / CAP_HEIGHT;
    const [r, g, b] = black ? [0, 0, 0] : hexToRgb(s.color);
    const a = (s.rotation * Math.PI) / 180;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const lineGap = capPt * 1.667;
    const total = (s.lines.length - 1) * lineGap;
    // Deslocamento vertical (no eixo do texto) da linha de base da 1ª linha.
    const firstBase =
      s.vAlign === 'top'
        ? -capPt
        : s.vAlign === 'middle'
          ? total / 2 - capPt / 2
          : s.vAlign === 'bottom'
            ? total + capPt * 0.2
            : 0;
    const ox = px(s.at.x);
    const oy = py(s.at.y);
    s.lines.forEach((raw, i) => {
      const line = toWinAnsi(raw);
      if (!line.trim()) return;
      const width = font.widthOfTextAtSize(line, size);
      const dx =
        s.hAlign === 'center' ? -width / 2 : s.hAlign === 'right' ? -width : 0;
      const dy = firstBase - i * lineGap;
      page.drawText(line, {
        x: ox + dx * cos - dy * sin,
        y: oy + dx * sin + dy * cos,
        size,
        font,
        rotate: degrees(s.rotation),
        color: rgb(r, g, b),
      });
    });
  }

  return doc.save();
}
