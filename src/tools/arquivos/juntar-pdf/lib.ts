import { PDFDocument } from 'pdf-lib';

/** Move o item de `from` para `to` sem alterar a lista original. */
export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || from >= list.length) return list;
  const target = Math.max(0, Math.min(list.length - 1, to));
  const copy = list.slice();
  const [item] = copy.splice(from, 1);
  copy.splice(target, 0, item);
  return copy;
}

export interface MergeSource {
  bytes: ArrayBuffer | Uint8Array;
  /** Páginas base 1 a incluir, na ordem. Vazio ou ausente = todas. */
  pages?: number[];
}

/** Junta os PDFs na ordem dada e devolve os bytes do novo arquivo. */
export async function mergePdfs(
  sources: MergeSource[],
  onProgress?: (done: number, total: number) => void,
): Promise<Uint8Array> {
  const out = await PDFDocument.create();
  out.setProducer('ferramentas.lauraesteves.com');
  out.setCreator('Juntar PDFs');
  let done = 0;
  for (const source of sources) {
    const doc = await PDFDocument.load(source.bytes, { updateMetadata: false });
    const indices =
      source.pages && source.pages.length > 0
        ? source.pages.map((page) => page - 1)
        : doc.getPageIndices();
    const copied = await out.copyPages(doc, indices);
    for (const page of copied) out.addPage(page);
    done += 1;
    onProgress?.(done, sources.length);
  }
  return out.save();
}

/** Nome do arquivo final a partir do primeiro arquivo da lista. */
export function mergedName(firstName: string | undefined): string {
  if (!firstName) return 'juntado.pdf';
  const base = firstName.replace(/\.pdf$/i, '');
  return `${base}-juntado.pdf`;
}
