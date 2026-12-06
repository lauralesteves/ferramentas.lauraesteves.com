import { zipSync } from 'fflate';
import { PDFDocument } from 'pdf-lib';
import { describePages, parseRanges } from '../_shared/doc-page-ranges';

export type SplitMode = 'intervalos' | 'extrair' | 'cada-pagina' | 'a-cada-n';

export type GroupsResult =
  | { ok: true; groups: number[][] }
  | { ok: false; error: string };

/** Monta os grupos de páginas (base 1) de cada arquivo de saída. */
export function buildGroups(
  mode: SplitMode,
  total: number,
  options: { ranges?: string; every?: number },
): GroupsResult {
  if (total < 1) return { ok: false, error: 'O PDF não tem páginas.' };
  if (mode === 'cada-pagina') {
    return {
      ok: true,
      groups: Array.from({ length: total }, (_, i) => [i + 1]),
    };
  }
  if (mode === 'a-cada-n') {
    const n = Math.floor(options.every ?? 0);
    if (!Number.isFinite(n) || n < 1) {
      return {
        ok: false,
        error: 'Informe um número de páginas maior que zero.',
      };
    }
    const groups: number[][] = [];
    for (let start = 1; start <= total; start += n) {
      const group: number[] = [];
      for (let page = start; page < start + n && page <= total; page += 1) {
        group.push(page);
      }
      groups.push(group);
    }
    return { ok: true, groups };
  }
  const parsed = parseRanges(options.ranges ?? '', total);
  if (!parsed.ok) return parsed;
  if (mode === 'extrair') return { ok: true, groups: [parsed.ranges.flat()] };
  return { ok: true, groups: parsed.ranges };
}

/** Nome do arquivo de uma parte: "relatorio-p1-3.pdf". */
export function partName(baseName: string, group: number[]): string {
  const base = baseName.replace(/\.pdf$/i, '') || 'documento';
  const label = describePages(group).replace(/, /g, '_');
  const short = label.length > 40 ? `${group[0]}-mais` : label;
  return `${base}-p${short}.pdf`;
}

export interface SplitPart {
  name: string;
  bytes: Uint8Array;
  pages: number;
}

/** Cria um PDF novo para cada grupo de páginas. */
export async function splitPdf(
  bytes: ArrayBuffer | Uint8Array,
  groups: number[][],
  baseName: string,
  onProgress?: (done: number, total: number) => void,
): Promise<SplitPart[]> {
  const source = await PDFDocument.load(bytes, { updateMetadata: false });
  const parts: SplitPart[] = [];
  const used = new Map<string, number>();
  for (const group of groups) {
    const out = await PDFDocument.create();
    out.setProducer('ferramentas.lauraesteves.com');
    const copied = await out.copyPages(
      source,
      group.map((page) => page - 1),
    );
    for (const page of copied) out.addPage(page);
    let name = partName(baseName, group);
    const count = used.get(name) ?? 0;
    used.set(name, count + 1);
    if (count > 0) name = name.replace(/\.pdf$/, `-${count + 1}.pdf`);
    parts.push({ name, bytes: await out.save(), pages: group.length });
    onProgress?.(parts.length, groups.length);
  }
  return parts;
}

/** Junta as partes em um .zip (sem recompressão: PDF já é comprimido). */
export function zipParts(parts: SplitPart[]): Uint8Array {
  const files: Record<string, [Uint8Array, { level: 0 }]> = {};
  for (const part of parts) files[part.name] = [part.bytes, { level: 0 }];
  return zipSync(files);
}
