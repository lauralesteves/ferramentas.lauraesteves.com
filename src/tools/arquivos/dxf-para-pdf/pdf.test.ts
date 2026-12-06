import { describe, expect, it } from 'vitest';
import { parseDxf } from './dxf';
import { computeLayout } from './layout';
import { buildPdf } from './pdf';

const SAMPLE = [
  '0',
  'SECTION',
  '2',
  'ENTITIES',
  '0',
  'LINE',
  '8',
  '0',
  '10',
  '0',
  '20',
  '0',
  '11',
  '100',
  '21',
  '50',
  '0',
  'TEXT',
  '8',
  '0',
  '10',
  '5',
  '20',
  '5',
  '40',
  '3',
  '1',
  'Planta ✓ Ø',
  '0',
  'ENDSEC',
  '0',
  'EOF',
].join('\n');

describe('buildPdf', () => {
  it('gera um PDF válido', async () => {
    const drawing = parseDxf(SAMPLE);
    if (!drawing.bounds) throw new Error('sem limites');
    const layout = computeLayout({
      drawingW: 100,
      drawingH: 50,
      paper: 'A4',
      orientation: 'paisagem',
      marginMm: 10,
      mode: 'ajustar',
      scaleN: 1,
    });
    const bytes = await buildPdf({
      shapes: drawing.shapes,
      bounds: drawing.bounds,
      unitMm: 1,
      layout,
      black: false,
      lineWidthMm: 0.25,
      hiddenLayers: new Set(),
      title: 'teste.dxf',
    });
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-');
  });
});
