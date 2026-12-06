import { describe, expect, it } from 'vitest';
import {
  computeLayout,
  groupPaths,
  suggestScale,
  svgPathData,
  toWinAnsi,
} from './layout';

const base = {
  drawingW: 1000,
  drawingH: 500,
  paper: 'A4' as const,
  orientation: 'paisagem' as const,
  marginMm: 10,
};

describe('computeLayout', () => {
  it('ajusta à página pela dimensão limitante', () => {
    const l = computeLayout({ ...base, mode: 'ajustar', scaleN: 1 });
    expect(l.pageW).toBe(297);
    expect(l.pageH).toBe(210);
    expect(l.scale).toBeCloseTo(277 / 1000);
    expect(l.drawnW).toBeCloseTo(277);
    expect(l.offsetX).toBeCloseTo(10);
    expect(l.offsetY).toBeCloseTo((210 - 138.5) / 2);
    expect(l.fits).toBe(true);
  });

  it('escala 1:N em mm reais', () => {
    const l = computeLayout({ ...base, mode: 'escala', scaleN: 5 });
    expect(l.drawnW).toBeCloseTo(200);
    expect(l.fits).toBe(true);
    expect(computeLayout({ ...base, mode: 'escala', scaleN: 2 }).fits).toBe(
      false,
    );
  });

  it('retrato troca as dimensões', () => {
    const l = computeLayout({
      ...base,
      orientation: 'retrato',
      mode: 'escala',
      scaleN: 1,
    });
    expect(l.pageW).toBe(210);
    expect(l.pageH).toBe(297);
  });

  it('sugere a menor escala usual que cabe', () => {
    expect(suggestScale(base)).toBe(5);
  });
});

describe('caminhos e texto', () => {
  const shapes = [
    {
      kind: 'path' as const,
      layer: 'A',
      color: '#ff0000',
      closed: true,
      points: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1, y: 1 },
      ],
    },
    {
      kind: 'path' as const,
      layer: 'B',
      color: '#00ff00',
      closed: false,
      points: [
        { x: 0, y: 0 },
        { x: 2, y: 2 },
      ],
    },
  ];

  it('agrupa por cor, respeita preto e camadas ocultas', () => {
    expect(groupPaths(shapes, false)).toHaveLength(2);
    expect(groupPaths(shapes, true)).toHaveLength(1);
    expect(groupPaths(shapes, false, new Set(['A']))).toHaveLength(1);
  });

  it('gera o d do SVG', () => {
    expect(svgPathData(groupPaths(shapes, false)[0])).toBe('M0 0L1 0L1 1Z');
  });

  it('troca caracteres fora do WinAnsi', () => {
    expect(toWinAnsi('Ø 10 ± 0,5 °C € ✓')).toBe('Ø 10 ± 0,5 °C € ?');
  });
});
