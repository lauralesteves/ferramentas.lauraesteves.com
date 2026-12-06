export interface PalletInput {
  /** Comprimento e largura do palete em cm. */
  palletL: number;
  palletW: number;
  /** Altura do próprio palete (madeira), cm. */
  palletH: number;
  /** Altura máxima total (palete + carga), cm. */
  maxHeight: number;
  /** Peso máximo da carga, kg. */
  maxWeight: number;
  /** Caixa: comprimento, largura, altura (cm) e peso (kg). */
  boxL: number;
  boxW: number;
  boxH: number;
  boxWeight: number;
}

export interface Block {
  x: number;
  y: number;
  cols: number;
  rows: number;
  /** Dimensões da caixa neste bloco (cm). */
  w: number;
  d: number;
}

export interface LayerPattern {
  name: string;
  count: number;
  blocks: Block[];
}

export interface PalletResult {
  pattern: LayerPattern;
  orientationA: number;
  orientationB: number;
  layers: number;
  /** Limite de caixas pelo peso (Infinity se sem limite). */
  byWeight: number;
  total: number;
  weight: number;
  limitedBy: 'altura' | 'peso';
  loadHeight: number;
  areaUsage: number;
  volumeUsage: number;
}

const grid = (L: number, W: number, w: number, d: number) =>
  w > 0 && d > 0
    ? { cols: Math.floor(L / w + 1e-9), rows: Math.floor(W / d + 1e-9) }
    : { cols: 0, rows: 0 };

/**
 * Melhor arranjo de uma camada: testa as duas orientações puras e combinações
 * em dois blocos (parte do palete numa orientação, o resto na outra).
 */
export function bestLayer(
  L: number,
  W: number,
  a: number,
  b: number,
): LayerPattern {
  const candidates: LayerPattern[] = [];
  const pure = (w: number, d: number, name: string) => {
    const g = grid(L, W, w, d);
    candidates.push({
      name,
      count: g.cols * g.rows,
      blocks: [{ x: 0, y: 0, cols: g.cols, rows: g.rows, w, d }],
    });
  };
  pure(a, b, 'Orientação A');
  pure(b, a, 'Orientação B');

  // dois blocos divididos ao longo do comprimento
  for (const [w1, d1, w2, d2] of [
    [a, b, b, a],
    [b, a, a, b],
  ]) {
    for (let c = 1; c * w1 <= L; c++) {
      const first = grid(c * w1, W, w1, d1);
      const rest = grid(L - c * w1, W, w2, d2);
      candidates.push({
        name: 'Misto',
        count: first.cols * first.rows + rest.cols * rest.rows,
        blocks: [
          { x: 0, y: 0, cols: first.cols, rows: first.rows, w: w1, d: d1 },
          { x: c * w1, y: 0, cols: rest.cols, rows: rest.rows, w: w2, d: d2 },
        ],
      });
    }
    // dividido ao longo da largura
    for (let r = 1; r * d1 <= W; r++) {
      const first = grid(L, r * d1, w1, d1);
      const rest = grid(L, W - r * d1, w2, d2);
      candidates.push({
        name: 'Misto',
        count: first.cols * first.rows + rest.cols * rest.rows,
        blocks: [
          { x: 0, y: 0, cols: first.cols, rows: first.rows, w: w1, d: d1 },
          { x: 0, y: r * d1, cols: rest.cols, rows: rest.rows, w: w2, d: d2 },
        ],
      });
    }
  }
  // prefere o padrão puro em caso de empate (mais simples de montar)
  return candidates.reduce((best, c) => (c.count > best.count ? c : best));
}

export function calcPallet(i: PalletInput): PalletResult | null {
  const req = [i.palletL, i.palletW, i.maxHeight, i.boxL, i.boxW, i.boxH];
  if (req.some((v) => !Number.isFinite(v) || v <= 0)) return null;
  const palletH = Number.isFinite(i.palletH) && i.palletH > 0 ? i.palletH : 0;
  const pattern = bestLayer(i.palletL, i.palletW, i.boxL, i.boxW);
  const orientationA = grid(i.palletL, i.palletW, i.boxL, i.boxW);
  const orientationB = grid(i.palletL, i.palletW, i.boxW, i.boxL);
  const layers = Math.max(
    0,
    Math.floor((i.maxHeight - palletH) / i.boxH + 1e-9),
  );
  const boxWeight =
    Number.isFinite(i.boxWeight) && i.boxWeight > 0 ? i.boxWeight : 0;
  const byWeight =
    boxWeight > 0 && Number.isFinite(i.maxWeight) && i.maxWeight > 0
      ? Math.floor(i.maxWeight / boxWeight + 1e-9)
      : Number.POSITIVE_INFINITY;
  const byHeight = pattern.count * layers;
  const total = Math.min(byHeight, byWeight);
  const usedLayers = pattern.count > 0 ? Math.ceil(total / pattern.count) : 0;
  return {
    pattern,
    orientationA: orientationA.cols * orientationA.rows,
    orientationB: orientationB.cols * orientationB.rows,
    layers,
    byWeight,
    total,
    weight: total * boxWeight,
    limitedBy: byWeight < byHeight ? 'peso' : 'altura',
    loadHeight: palletH + usedLayers * i.boxH,
    areaUsage:
      ((pattern.count * i.boxL * i.boxW) / (i.palletL * i.palletW)) * 100,
    volumeUsage:
      layers > 0
        ? ((total * i.boxL * i.boxW * i.boxH) /
            (i.palletL * i.palletW * (i.maxHeight - palletH))) *
          100
        : 0,
  };
}
