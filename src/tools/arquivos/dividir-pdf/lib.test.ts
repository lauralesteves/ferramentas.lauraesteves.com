import { unzipSync } from 'fflate';
import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { buildGroups, partName, splitPdf, zipParts } from './lib';

describe('buildGroups', () => {
  it('uma página por arquivo', () => {
    expect(buildGroups('cada-pagina', 3, {})).toEqual({
      ok: true,
      groups: [[1], [2], [3]],
    });
  });

  it('a cada N páginas, com sobra no final', () => {
    expect(buildGroups('a-cada-n', 5, { every: 2 })).toEqual({
      ok: true,
      groups: [[1, 2], [3, 4], [5]],
    });
    expect(buildGroups('a-cada-n', 5, { every: 0 }).ok).toBe(false);
  });

  it('intervalos viram um arquivo cada; extrair junta tudo', () => {
    expect(buildGroups('intervalos', 10, { ranges: '1-3, 5' })).toEqual({
      ok: true,
      groups: [[1, 2, 3], [5]],
    });
    expect(buildGroups('extrair', 10, { ranges: '1-3, 5' })).toEqual({
      ok: true,
      groups: [[1, 2, 3, 5]],
    });
    expect(buildGroups('intervalos', 2, { ranges: '4' }).ok).toBe(false);
  });
});

describe('partName', () => {
  it('descreve as páginas no nome', () => {
    expect(partName('Relatorio.pdf', [1, 2, 3])).toBe('Relatorio-p1-3.pdf');
    expect(partName('a.pdf', [2, 4])).toBe('a-p2_4.pdf');
  });
});

describe('splitPdf e zipParts', () => {
  it('gera um PDF por grupo e um zip com todos', async () => {
    const doc = await PDFDocument.create();
    for (const width of [100, 200, 300, 400]) doc.addPage([width, 500]);
    const bytes = await doc.save();
    const parts = await splitPdf(bytes, [[1, 2], [4], [4]], 'teste.pdf');
    expect(parts.map((part) => part.name)).toEqual([
      'teste-p1-2.pdf',
      'teste-p4.pdf',
      'teste-p4-2.pdf',
    ]);
    const second = await PDFDocument.load(parts[1].bytes);
    expect(second.getPage(0).getWidth()).toBe(400);
    const unzipped = unzipSync(zipParts(parts));
    expect(Object.keys(unzipped)).toHaveLength(3);
  });
});
