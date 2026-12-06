/** Diff de textos por linha (Myers) com destaque por palavra nas linhas alteradas. */

export type Op = 'equal' | 'insert' | 'delete';

export interface Edit<T> {
  op: Op;
  value: T;
}

/**
 * Algoritmo de Myers (O(ND)). `eq` compara itens; o resultado preserva a ordem
 * dos itens originais (deleções antes de inserções em cada trecho alterado).
 */
export function diff<T>(
  a: T[],
  b: T[],
  eq: (x: T, y: T) => boolean = (x, y) => x === y,
): Edit<T>[] {
  // Prefixo e sufixo comuns saem de graça.
  let start = 0;
  while (start < a.length && start < b.length && eq(a[start], b[start]))
    start += 1;
  let endA = a.length;
  let endB = b.length;
  while (endA > start && endB > start && eq(a[endA - 1], b[endB - 1])) {
    endA -= 1;
    endB -= 1;
  }
  const midA = a.slice(start, endA);
  const midB = b.slice(start, endB);
  const head = a.slice(0, start).map((value) => ({ op: 'equal' as Op, value }));
  const tail = a.slice(endA).map((value) => ({ op: 'equal' as Op, value }));
  return [...head, ...myers(midA, midB, eq), ...tail];
}

/** Acima disso de diferenças, o trecho do meio vira "tudo removido, tudo inserido". */
export const MAX_EDIT_DISTANCE = 4000;

function myers<T>(a: T[], b: T[], eq: (x: T, y: T) => boolean): Edit<T>[] {
  const n = a.length;
  const m = b.length;
  if (n === 0) return b.map((value) => ({ op: 'insert', value }));
  if (m === 0) return a.map((value) => ({ op: 'delete', value }));
  const max = n + m;
  const offset = max + 1;
  const v = new Int32Array(2 * max + 4);
  // Guarda só a faixa [-d, d] de cada passo, para caber na memória.
  const trace: Int32Array[] = [];
  let found = false;
  for (let d = 0; d <= max && !found; d += 1) {
    if (d > MAX_EDIT_DISTANCE)
      return [
        ...a.map((value) => ({ op: 'delete' as Op, value })),
        ...b.map((value) => ({ op: 'insert' as Op, value })),
      ];
    trace.push(v.slice(offset - d - 1, offset + d + 2));
    for (let k = -d; k <= d; k += 2) {
      let x: number;
      if (k === -d || (k !== d && v[offset + k - 1] < v[offset + k + 1]))
        x = v[offset + k + 1];
      else x = v[offset + k - 1] + 1;
      let y = x - k;
      while (x < n && y < m && eq(a[x], b[y])) {
        x += 1;
        y += 1;
      }
      v[offset + k] = x;
      if (x >= n && y >= m) {
        found = true;
        break;
      }
    }
  }
  // Volta pelo histórico montando as edições.
  const edits: Edit<T>[] = [];
  let x = n;
  let y = m;
  for (let d = trace.length - 1; d >= 0; d -= 1) {
    const vd = trace[d];
    const base = d + 1; // índice de k = 0 dentro da faixa guardada
    const k = x - y;
    let prevK: number;
    if (k === -d || (k !== d && vd[base + k - 1] < vd[base + k + 1]))
      prevK = k + 1;
    else prevK = k - 1;
    const prevX = vd[base + prevK];
    const prevY = prevX - prevK;
    while (x > prevX && y > prevY) {
      edits.push({ op: 'equal', value: a[x - 1] });
      x -= 1;
      y -= 1;
    }
    if (d > 0) {
      if (x === prevX) edits.push({ op: 'insert', value: b[y - 1] });
      else edits.push({ op: 'delete', value: a[x - 1] });
    }
    x = prevX;
    y = prevY;
  }
  return reorder(edits.reverse());
}

/** Dentro de cada trecho alterado, põe as deleções antes das inserções. */
function reorder<T>(edits: Edit<T>[]): Edit<T>[] {
  const out: Edit<T>[] = [];
  let dels: Edit<T>[] = [];
  let ins: Edit<T>[] = [];
  const flush = () => {
    out.push(...dels, ...ins);
    dels = [];
    ins = [];
  };
  for (const e of edits) {
    if (e.op === 'delete') dels.push(e);
    else if (e.op === 'insert') ins.push(e);
    else {
      flush();
      out.push(e);
    }
  }
  flush();
  return out;
}

export interface Segment {
  text: string;
  changed: boolean;
}

export type Row =
  | { type: 'equal'; left: number; right: number; text: string }
  | { type: 'delete'; left: number; text: string; segments?: Segment[] }
  | { type: 'insert'; right: number; text: string; segments?: Segment[] };

export interface CompareOptions {
  ignoreCase?: boolean;
  ignoreWhitespace?: boolean;
}

const tokenize = (line: string) =>
  line.match(/\s+|[\p{L}\p{N}_]+|[^\s\p{L}\p{N}_]/gu) ?? [];

function mergeSegments(segments: Segment[]): Segment[] {
  const out: Segment[] = [];
  for (const s of segments) {
    const last = out[out.length - 1];
    if (last && last.changed === s.changed) last.text += s.text;
    else out.push({ ...s });
  }
  return out;
}

/** Destaque por palavra entre uma linha antiga e uma nova. */
export function wordDiff(
  oldLine: string,
  newLine: string,
): { left: Segment[]; right: Segment[] } {
  const edits = diff(tokenize(oldLine), tokenize(newLine));
  const left: Segment[] = [];
  const right: Segment[] = [];
  for (const e of edits) {
    if (e.op !== 'insert')
      left.push({ text: e.value, changed: e.op === 'delete' });
    if (e.op !== 'delete')
      right.push({ text: e.value, changed: e.op === 'insert' });
  }
  return { left: mergeSegments(left), right: mergeSegments(right) };
}

/** Compara dois textos e devolve linhas numeradas prontas para exibir. */
export function compareTexts(
  a: string,
  b: string,
  options: CompareOptions = {},
): Row[] {
  const norm = (s: string) => {
    let t = s;
    if (options.ignoreWhitespace) t = t.trim().replace(/\s+/g, ' ');
    if (options.ignoreCase) t = t.toLocaleLowerCase('pt-BR');
    return t;
  };
  const linesA = a === '' ? [] : a.split(/\r?\n/);
  const linesB = b === '' ? [] : b.split(/\r?\n/);
  const ia = linesA.map((text, i) => ({ text, key: norm(text), i }));
  const ib = linesB.map((text, i) => ({ text, key: norm(text), i }));
  const edits = diff(ia, ib, (x, y) => x.key === y.key);

  const rows: Row[] = [];
  let ln = 0;
  let rn = 0;
  let k = 0;
  while (k < edits.length) {
    const e = edits[k];
    if (e.op === 'equal') {
      rows.push({
        type: 'equal',
        left: ln + 1,
        right: rn + 1,
        text: e.value.text,
      });
      ln += 1;
      rn += 1;
      // Avança o lado direito pela correspondência certa.
      k += 1;
      continue;
    }
    const dels: string[] = [];
    const ins: string[] = [];
    while (k < edits.length && edits[k].op === 'delete')
      dels.push(edits[k++].value.text);
    while (k < edits.length && edits[k].op === 'insert')
      ins.push(edits[k++].value.text);
    const pairs = Math.min(dels.length, ins.length);
    const wd = Array.from({ length: pairs }, (_, i) =>
      wordDiff(dels[i], ins[i]),
    );
    dels.forEach((text, i) => {
      rows.push({ type: 'delete', left: ln + 1, text, segments: wd[i]?.left });
      ln += 1;
    });
    ins.forEach((text, i) => {
      rows.push({
        type: 'insert',
        right: rn + 1,
        text,
        segments: wd[i]?.right,
      });
      rn += 1;
    });
  }
  return rows;
}

export interface DiffStats {
  added: number;
  removed: number;
  unchanged: number;
}

export function stats(rows: Row[]): DiffStats {
  return {
    added: rows.filter((r) => r.type === 'insert').length,
    removed: rows.filter((r) => r.type === 'delete').length,
    unchanged: rows.filter((r) => r.type === 'equal').length,
  };
}

/** Saída no formato de patch unificado simplificado (sem cabeçalhos @@). */
export function toUnified(rows: Row[]): string {
  return rows
    .map((r) =>
      r.type === 'equal'
        ? ` ${r.text}`
        : r.type === 'delete'
          ? `-${r.text}`
          : `+${r.text}`,
    )
    .join('\n');
}

export type SideCell = {
  number: number;
  text: string;
  segments?: Segment[];
  type: Row['type'];
} | null;

/** Alinha as linhas para a vista lado a lado. */
export function sideBySide(rows: Row[]): [SideCell, SideCell][] {
  const out: [SideCell, SideCell][] = [];
  let i = 0;
  while (i < rows.length) {
    const r = rows[i];
    if (r.type === 'equal') {
      out.push([
        { number: r.left, text: r.text, type: 'equal' },
        { number: r.right, text: r.text, type: 'equal' },
      ]);
      i += 1;
      continue;
    }
    const dels: SideCell[] = [];
    const ins: SideCell[] = [];
    while (i < rows.length && rows[i].type === 'delete') {
      const d = rows[i] as Extract<Row, { type: 'delete' }>;
      dels.push({
        number: d.left,
        text: d.text,
        segments: d.segments,
        type: 'delete',
      });
      i += 1;
    }
    while (i < rows.length && rows[i].type === 'insert') {
      const n = rows[i] as Extract<Row, { type: 'insert' }>;
      ins.push({
        number: n.right,
        text: n.text,
        segments: n.segments,
        type: 'insert',
      });
      i += 1;
    }
    for (let j = 0; j < Math.max(dels.length, ins.length); j += 1)
      out.push([dels[j] ?? null, ins[j] ?? null]);
  }
  return out;
}
