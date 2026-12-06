import { describe, expect, it } from 'vitest';
import {
  aciToHex,
  bulgePoints,
  DxfError,
  decodeDxf,
  type PathShape,
  parseDxf,
  splinePoints,
  stripMtext,
  type TextShape,
  unitsToMm,
} from './dxf';

const dxf = (...pairs: (string | number)[]) => {
  const lines: string[] = [];
  for (let i = 0; i < pairs.length; i += 2) {
    lines.push(String(pairs[i]), String(pairs[i + 1]));
  }
  return lines.join('\n');
};

const SAMPLE = dxf(
  0,
  'SECTION',
  2,
  'HEADER',
  9,
  '$INSUNITS',
  70,
  5,
  0,
  'ENDSEC',
  0,
  'SECTION',
  2,
  'TABLES',
  0,
  'TABLE',
  2,
  'LAYER',
  0,
  'LAYER',
  2,
  'Paredes',
  70,
  0,
  62,
  1,
  0,
  'LAYER',
  2,
  'Oculta',
  70,
  0,
  62,
  -3,
  0,
  'ENDTAB',
  0,
  'ENDSEC',
  0,
  'SECTION',
  2,
  'BLOCKS',
  0,
  'BLOCK',
  2,
  'Q',
  10,
  0,
  20,
  0,
  0,
  'LINE',
  8,
  '0',
  10,
  0,
  20,
  0,
  11,
  1,
  21,
  0,
  0,
  'ENDBLK',
  0,
  'ENDSEC',
  0,
  'SECTION',
  2,
  'ENTITIES',
  0,
  'LINE',
  8,
  'Paredes',
  10,
  0,
  20,
  0,
  11,
  100,
  21,
  0,
  0,
  'LINE',
  8,
  'Oculta',
  10,
  0,
  20,
  0,
  11,
  5,
  21,
  5,
  0,
  'CIRCLE',
  8,
  '0',
  10,
  50,
  20,
  50,
  40,
  10,
  0,
  'ARC',
  8,
  '0',
  10,
  0,
  20,
  0,
  40,
  10,
  50,
  0,
  51,
  90,
  0,
  'LWPOLYLINE',
  8,
  '0',
  90,
  3,
  70,
  1,
  10,
  0,
  20,
  0,
  10,
  10,
  20,
  0,
  10,
  10,
  20,
  10,
  0,
  'POLYLINE',
  8,
  '0',
  66,
  1,
  70,
  0,
  0,
  'VERTEX',
  8,
  '0',
  10,
  1,
  20,
  1,
  0,
  'VERTEX',
  8,
  '0',
  10,
  2,
  20,
  2,
  0,
  'SEQEND',
  0,
  'TEXT',
  8,
  '0',
  10,
  3,
  20,
  4,
  40,
  2.5,
  1,
  'Cota %%c10',
  0,
  'MTEXT',
  8,
  '0',
  10,
  0,
  20,
  80,
  40,
  3,
  71,
  1,
  1,
  '{\\fArial;Linha 1}\\PLinha 2',
  0,
  'INSERT',
  8,
  'Paredes',
  2,
  'Q',
  10,
  10,
  20,
  20,
  41,
  2,
  42,
  2,
  50,
  90,
  0,
  'HATCH',
  8,
  '0',
  0,
  'ENDSEC',
  0,
  'EOF',
);

describe('parseDxf', () => {
  const drawing = parseDxf(SAMPLE);

  it('lê unidade, camadas e contagens', () => {
    expect(drawing.insUnits).toBe(5);
    expect(drawing.counts).toMatchObject({
      LINE: 2,
      CIRCLE: 1,
      ARC: 1,
      LWPOLYLINE: 1,
      POLYLINE: 1,
      TEXT: 1,
      MTEXT: 1,
      INSERT: 1,
    });
    expect(drawing.ignored.HATCH).toBe(1);
    expect(drawing.ignored['LINE (camada desligada)']).toBe(1);
  });

  it('usa a cor da camada e ignora camada desligada', () => {
    const first = drawing.shapes[0] as PathShape;
    expect(first.layer).toBe('Paredes');
    expect(first.color).toBe('#ff0000');
    expect(drawing.shapes.some((s) => s.layer === 'Oculta')).toBe(false);
  });

  it('fecha a LWPOLYLINE e lê a POLYLINE com vértices', () => {
    const paths = drawing.shapes.filter(
      (s) => s.kind === 'path',
    ) as PathShape[];
    const lw = paths.find((p) => p.closed && p.points.length === 3);
    expect(lw?.points).toEqual([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
    ]);
    expect(
      paths.some((p) => p.points.length === 2 && p.points[1].x === 2),
    ).toBe(true);
  });

  it('expande o INSERT com escala, rotação e camada herdada', () => {
    const inserted = drawing.shapes.find(
      (s) =>
        s.kind === 'path' && s.layer === 'Paredes' && s !== drawing.shapes[0],
    ) as PathShape;
    expect(inserted.points[0].x).toBeCloseTo(10);
    expect(inserted.points[0].y).toBeCloseTo(20);
    expect(inserted.points[1].x).toBeCloseTo(10);
    expect(inserted.points[1].y).toBeCloseTo(22);
  });

  it('decodifica textos', () => {
    const texts = drawing.shapes.filter(
      (s) => s.kind === 'text',
    ) as TextShape[];
    expect(texts[0].lines).toEqual(['Cota Ø10']);
    expect(texts[1].lines).toEqual(['Linha 1', 'Linha 2']);
    expect(texts[1].vAlign).toBe('top');
  });

  it('calcula os limites', () => {
    expect(drawing.bounds?.minX).toBeCloseTo(0);
    expect(drawing.bounds?.maxX).toBeCloseTo(100);
    expect(drawing.bounds?.maxY).toBeGreaterThanOrEqual(80);
  });
});

describe('bulgePoints', () => {
  it('bulge 1 é um semicírculo anti-horário', () => {
    const pts = bulgePoints({ x: 0, y: 0 }, { x: 2, y: 0 }, 1);
    expect(pts[0]).toEqual({ x: 0, y: 0 });
    expect(pts[pts.length - 1]).toEqual({ x: 2, y: 0 });
    const mid = pts[Math.floor(pts.length / 2)];
    expect(mid.x).toBeCloseTo(1);
    expect(mid.y).toBeCloseTo(-1);
  });

  it('bulge negativo vai para o outro lado', () => {
    const pts = bulgePoints({ x: 0, y: 0 }, { x: 2, y: 0 }, -1);
    expect(pts[Math.floor(pts.length / 2)].y).toBeCloseTo(1);
  });

  it('bulge 0 é reta', () => {
    expect(bulgePoints({ x: 0, y: 0 }, { x: 1, y: 1 }, 0)).toHaveLength(2);
  });
});

describe('unidades e cores', () => {
  it('converte $INSUNITS para mm', () => {
    expect(unitsToMm(4)).toBe(1);
    expect(unitsToMm(5)).toBe(10);
    expect(unitsToMm(6)).toBe(1000);
    expect(unitsToMm(1)).toBe(25.4);
    expect(unitsToMm(0)).toBe(1);
  });

  it('cor 7 sai preta e as básicas batem', () => {
    expect(aciToHex(7)).toBe('#000000');
    expect(aciToHex(1)).toBe('#ff0000');
    expect(aciToHex(5)).toBe('#0000ff');
    expect(aciToHex(30)).toMatch(/^#[0-9a-f]{6}$/);
  });
});

describe('MTEXT e spline', () => {
  it('remove formatação', () => {
    expect(stripMtext('\\H2.5;Olá\\Pmundo\\~!')).toEqual(['Olá', 'mundo !']);
    expect(stripMtext('\\S1^2;')).toEqual(['1/2']);
  });

  it('spline passa pelas pontas (nós fixados)', () => {
    const pts = splinePoints(
      2,
      [0, 0, 0, 1, 1, 1],
      [
        { x: 0, y: 0 },
        { x: 1, y: 2 },
        { x: 2, y: 0 },
      ],
    );
    expect(pts[0]).toEqual({ x: 0, y: 0 });
    expect(pts[pts.length - 1].x).toBeCloseTo(2);
    expect(pts[Math.floor(pts.length / 2)].y).toBeCloseTo(1);
  });
});

describe('decodeDxf', () => {
  it('recusa DWG e DXF binário', () => {
    const enc = new TextEncoder();
    expect(() => decodeDxf(enc.encode('AC1032\u0000\u0000'))).toThrow(DxfError);
    expect(() => decodeDxf(enc.encode('AutoCAD Binary DXF\r\n'))).toThrow(
      DxfError,
    );
  });

  it('cai para Windows-1252 quando não é UTF-8', () => {
    expect(decodeDxf(new Uint8Array([0x63, 0xe9]))).toBe('cé');
  });
});
