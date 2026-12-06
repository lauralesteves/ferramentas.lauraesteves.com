export interface Piece {
  name: string;
  /** Largura em cm (no sentido da largura do tecido, quando o fio é respeitado). */
  width: number;
  /** Comprimento em cm (no sentido do fio / ourela). */
  length: number;
  qty: number;
}

export interface FabricParams {
  pieces: Piece[];
  /** Largura útil do tecido em cm. */
  fabricWidth: number;
  /** Margem de costura em cm, somada em cada lado da peça. */
  seam: number;
  /** Se falso, a peça não pode girar (fio/estampa direcional). */
  allowRotate: boolean;
  /** Perda em % (encolhimento, acertos de corte, estampa). */
  waste: number;
}

export interface Placed {
  piece: number;
  x: number;
  y: number;
  w: number;
  h: number;
  rotated: boolean;
}

export interface Shelf {
  y: number;
  height: number;
  used: number;
}

export interface FabricResult {
  placed: Placed[];
  shelves: Shelf[];
  /** Comprimento usado pelo encaixe, em cm. */
  layoutLength: number;
  /** Comprimento com perda, em cm. */
  withWaste: number;
  /** Metros a comprar, arredondado para cima em 0,10 m. */
  meters: number;
  /** Área das peças (com margem) / área do tecido usado, em %. */
  usage: number;
  /** Peças que não cabem na largura do tecido. */
  tooWide: number[];
}

/** Arredonda metros para cima em passos de 0,10 m. */
export const roundMeters = (cm: number): number =>
  Math.ceil(cm / 10 - 1e-9) / 10;

/**
 * Encaixe simples por fileiras (shelf packing, first-fit decreasing): as
 * peças maiores entram primeiro; cada peça vai para a primeira fileira em que
 * couber, ou abre uma fileira nova.
 */
export function layoutFabric(p: FabricParams): FabricResult | null {
  if (!(p.fabricWidth > 0) || !Number.isFinite(p.seam) || p.seam < 0)
    return null;
  const W = p.fabricWidth;
  const items: { piece: number; w: number; h: number }[] = [];
  const tooWide: number[] = [];
  p.pieces.forEach((pc, i) => {
    if (!(pc.width > 0 && pc.length > 0 && pc.qty > 0)) return;
    const w = pc.width + 2 * p.seam;
    const h = pc.length + 2 * p.seam;
    const fits = w <= W || (p.allowRotate && h <= W);
    if (!fits) {
      tooWide.push(i);
      return;
    }
    for (let k = 0; k < Math.floor(pc.qty); k++) items.push({ piece: i, w, h });
  });
  if (items.length === 0 && tooWide.length === 0) return null;

  // maiores primeiro (pelo lado que define a altura da fileira)
  items.sort((a, b) => {
    const ka = p.allowRotate ? Math.max(a.w, a.h) : a.h;
    const kb = p.allowRotate ? Math.max(b.w, b.h) : b.h;
    return kb - ka || b.w * b.h - a.w * a.h;
  });

  const shelves: Shelf[] = [];
  const placed: Placed[] = [];
  let y = 0;

  for (const it of items) {
    const options = [{ w: it.w, h: it.h, rotated: false }];
    if (p.allowRotate && it.w !== it.h)
      options.push({ w: it.h, h: it.w, rotated: true });
    const valid = options.filter((o) => o.w <= W);

    // 1) fileira existente: escolhe a que deixa menos sobra de altura
    let best: {
      shelf: Shelf;
      o: (typeof options)[number];
      score: number;
    } | null = null;
    for (const shelf of shelves) {
      for (const o of valid) {
        if (o.h <= shelf.height && shelf.used + o.w <= W) {
          const score = shelf.height - o.h + o.w / W;
          if (!best || score < best.score) best = { shelf, o, score };
        }
      }
    }
    if (best) {
      placed.push({
        piece: it.piece,
        x: best.shelf.used,
        y: best.shelf.y,
        w: best.o.w,
        h: best.o.h,
        rotated: best.o.rotated,
      });
      best.shelf.used += best.o.w;
      continue;
    }

    // 2) nova fileira: orientação com menor altura
    const o = valid.reduce((a, b) => (b.h < a.h ? b : a));
    const shelf: Shelf = { y, height: o.h, used: o.w };
    shelves.push(shelf);
    placed.push({
      piece: it.piece,
      x: 0,
      y,
      w: o.w,
      h: o.h,
      rotated: o.rotated,
    });
    y += o.h;
  }

  const layoutLength = y;
  const withWaste = layoutLength * (1 + Math.max(0, p.waste || 0) / 100);
  const area = placed.reduce((s, pl) => s + pl.w * pl.h, 0);
  return {
    placed,
    shelves,
    layoutLength,
    withWaste,
    meters: roundMeters(withWaste),
    usage: layoutLength > 0 ? (area / (layoutLength * W)) * 100 : 0,
    tooWide,
  };
}
