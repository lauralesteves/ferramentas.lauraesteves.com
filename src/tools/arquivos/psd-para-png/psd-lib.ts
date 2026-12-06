/** Regras puras do PSD para PNG (sem canvas, testáveis no Node). */

export type Pixels = Uint8ClampedArray<ArrayBuffer>;

export interface LayerNode {
  id: number;
  name: string;
  depth: number;
  parentId: number | null;
  isGroup: boolean;
  /** Ids dos filhos, de baixo para cima (ordem de desenho). */
  children: number[];
  /** Oculta no próprio arquivo. */
  hidden: boolean;
  /** Visível de fato (ela e todos os grupos acima dela). */
  visible: boolean;
  /** 0 a 1. */
  opacity: number;
  blendMode: string;
  left: number;
  top: number;
  width: number;
  height: number;
  clipping: boolean;
  /** Coisas que a prévia não reproduz (efeitos, ajuste…). */
  notes: string[];
  pixels?: Pixels;
}

/** Subconjunto do `Layer` do ag-psd que usamos. */
export interface LayerLike {
  name?: string;
  hidden?: boolean;
  opacity?: number;
  blendMode?: string;
  left?: number;
  top?: number;
  right?: number;
  bottom?: number;
  clipping?: boolean;
  children?: LayerLike[];
  effects?: unknown;
  adjustment?: unknown;
  text?: unknown;
  placedLayer?: unknown;
}

/**
 * Achata a árvore de camadas do ag-psd (filhos de baixo para cima) numa lista
 * na ordem do painel do Photoshop: de cima para baixo, grupo antes dos filhos.
 */
export function flattenLayers(
  roots: LayerLike[],
  getPixels: (layer: LayerLike) => Pixels | undefined = () => undefined,
): { nodes: LayerNode[]; rootIds: number[] } {
  const nodes: LayerNode[] = [];
  let nextId = 0;

  const visit = (
    layer: LayerLike,
    depth: number,
    parentId: number | null,
    parentVisible: boolean,
  ): number => {
    const id = nextId++;
    const isGroup = Array.isArray(layer.children);
    const left = layer.left ?? 0;
    const top = layer.top ?? 0;
    const notes: string[] = [];
    if (layer.effects) notes.push('efeitos não aplicados');
    if (layer.adjustment) notes.push('camada de ajuste');
    if (layer.text) notes.push('texto');
    if (layer.placedLayer) notes.push('objeto inteligente');
    if (layer.clipping) notes.push('máscara de recorte');
    const node: LayerNode = {
      id,
      name: layer.name?.trim() || (isGroup ? 'Grupo' : 'Camada'),
      depth,
      parentId,
      isGroup,
      children: [],
      hidden: !!layer.hidden,
      visible: parentVisible && !layer.hidden,
      opacity: layer.opacity ?? 1,
      blendMode: layer.blendMode ?? (isGroup ? 'pass through' : 'normal'),
      left,
      top,
      width: Math.max(0, (layer.right ?? left) - left),
      height: Math.max(0, (layer.bottom ?? top) - top),
      clipping: !!layer.clipping,
      notes,
      pixels: isGroup ? undefined : getPixels(layer),
    };
    nodes.push(node);
    if (isGroup) {
      const kids = layer.children ?? [];
      // Painel mostra de cima para baixo; ag-psd guarda de baixo para cima.
      const ids: number[] = [];
      for (let i = kids.length - 1; i >= 0; i--) {
        ids.push(visit(kids[i], depth + 1, id, node.visible));
      }
      node.children = ids.reverse();
    }
    return id;
  };

  const rootIds: number[] = [];
  for (let i = roots.length - 1; i >= 0; i--) {
    rootIds.push(visit(roots[i], 0, null, true));
  }
  return { nodes, rootIds: rootIds.reverse() };
}

type AnyPixels = Uint8ClampedArray | Uint8Array | Uint16Array | Float32Array;

const linearToSrgb = (v: number) => {
  const c = Math.max(0, Math.min(1, v));
  return c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055;
};

/** Converte RGBA de 8, 16 ou 32 bits por canal para RGBA de 8 bits. */
export function to8bit(data: AnyPixels): Pixels {
  const out = new Uint8ClampedArray(data.length);
  if (data instanceof Uint16Array) {
    for (let i = 0; i < data.length; i++) out[i] = Math.round(data[i] / 257);
  } else if (data instanceof Float32Array) {
    for (let i = 0; i < data.length; i++) {
      const v = (i & 3) === 3 ? data[i] : linearToSrgb(data[i]);
      out[i] = Math.round(Math.max(0, Math.min(1, v)) * 255);
    }
  } else {
    out.set(data);
  }
  return out;
}

export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Multiplica o alfa da camada pela máscara (tons de cinza no canal R da
 * máscara). Fora da máscara vale `defaultColor` (0 = oculta, 255 = mostra).
 */
export function applyMask(
  pixels: Pixels,
  layer: Rect,
  mask: Pixels,
  maskRect: Rect,
  defaultColor: number,
): void {
  for (let y = 0; y < layer.height; y++) {
    const my = layer.top + y - maskRect.top;
    for (let x = 0; x < layer.width; x++) {
      const mx = layer.left + x - maskRect.left;
      const inside =
        mx >= 0 && my >= 0 && mx < maskRect.width && my < maskRect.height;
      const m = inside ? mask[(my * maskRect.width + mx) * 4] : defaultColor;
      const i = (y * layer.width + x) * 4 + 3;
      pixels[i] = Math.round((pixels[i] * m) / 255);
    }
  }
}

/** Verdadeiro se todos os pixels são iguais (imagem composta "vazia"). */
export function isUniform(pixels: ArrayLike<number>): boolean {
  if (pixels.length < 8) return true;
  const [r, g, b, a] = [pixels[0], pixels[1], pixels[2], pixels[3]];
  for (let i = 4; i < pixels.length; i += 4) {
    if (
      pixels[i] !== r ||
      pixels[i + 1] !== g ||
      pixels[i + 2] !== b ||
      pixels[i + 3] !== a
    ) {
      return false;
    }
  }
  return true;
}

/** Nome de arquivo seguro, sem barras nem caracteres proibidos no Windows. */
export function sanitizeFileName(name: string, fallback = 'camada'): string {
  const clean = name
    .normalize('NFC')
    // biome-ignore lint/suspicious/noControlCharactersInRegex: remove caracteres de controle
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+/, '')
    .slice(0, 80)
    .trim();
  return clean || fallback;
}

/**
 * Caminhos dos PNGs dentro do zip: pastas para os grupos, numeração na ordem
 * do painel e nomes únicos.
 */
export function layerPaths(nodes: LayerNode[]): Map<number, string> {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const folder = (node: LayerNode): string => {
    const parts: string[] = [];
    let p = node.parentId === null ? undefined : byId.get(node.parentId);
    while (p) {
      parts.unshift(sanitizeFileName(p.name, 'grupo'));
      p = p.parentId === null ? undefined : byId.get(p.parentId);
    }
    return parts.length ? `${parts.join('/')}/` : '';
  };
  const used = new Set<string>();
  const result = new Map<number, string>();
  let index = 0;
  for (const node of nodes) {
    if (node.isGroup) continue;
    index += 1;
    const base = `${folder(node)}${String(index).padStart(3, '0')} ${sanitizeFileName(node.name)}`;
    let path = `${base}.png`;
    let n = 2;
    while (used.has(path.toLowerCase())) path = `${base} (${n++}).png`;
    used.add(path.toLowerCase());
    result.set(node.id, path);
  }
  return result;
}

const BLEND: Record<string, GlobalCompositeOperation> = {
  normal: 'source-over',
  'pass through': 'source-over',
  dissolve: 'source-over',
  multiply: 'multiply',
  screen: 'screen',
  overlay: 'overlay',
  darken: 'darken',
  lighten: 'lighten',
  'color dodge': 'color-dodge',
  'color burn': 'color-burn',
  'hard light': 'hard-light',
  'soft light': 'soft-light',
  difference: 'difference',
  exclusion: 'exclusion',
  hue: 'hue',
  saturation: 'saturation',
  color: 'color',
  luminosity: 'luminosity',
};

/** Modo de mesclagem do Photoshop para o equivalente do canvas (ou normal). */
export const blendToCanvas = (mode: string): GlobalCompositeOperation =>
  BLEND[mode] ?? 'source-over';

export const COLOR_MODES: Record<number, string> = {
  0: 'Bitmap',
  1: 'Tons de cinza',
  2: 'Cores indexadas',
  3: 'RGB',
  4: 'CMYK',
  7: 'Multicanal',
  8: 'Duotone',
  9: 'Lab',
};
