import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { mergedName, mergePdfs, moveItem } from './lib';

async function makePdf(widths: number[]): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (const width of widths) doc.addPage([width, 500]);
  return doc.save();
}

describe('moveItem', () => {
  it('move para cima e para baixo', () => {
    expect(moveItem(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
    expect(moveItem(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b']);
  });

  it('ignora índices inválidos e limita o destino', () => {
    const list = ['a', 'b'];
    expect(moveItem(list, 5, 0)).toBe(list);
    expect(moveItem(list, 0, 10)).toEqual(['b', 'a']);
  });
});

describe('mergePdfs', () => {
  it('junta na ordem e respeita a seleção de páginas', async () => {
    const a = await makePdf([100, 110]);
    const b = await makePdf([200, 210, 220]);
    let calls = 0;
    const merged = await mergePdfs(
      [{ bytes: b, pages: [3, 1] }, { bytes: a }],
      () => {
        calls += 1;
      },
    );
    const doc = await PDFDocument.load(merged);
    expect(doc.getPageCount()).toBe(4);
    expect(doc.getPages().map((page) => page.getWidth())).toEqual([
      220, 200, 100, 110,
    ]);
    expect(calls).toBe(2);
  });
});

describe('mergedName', () => {
  it('deriva o nome do primeiro arquivo', () => {
    expect(mergedName('Contrato.PDF')).toBe('Contrato-juntado.pdf');
    expect(mergedName(undefined)).toBe('juntado.pdf');
  });
});
