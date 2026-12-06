import { blendToCanvas, type LayerNode, type Pixels } from './psd-lib';

/** Canvas com os pixels RGBA de 8 bits. */
export function pixelsToCanvas(
  pixels: Pixels,
  width: number,
  height: number,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  if (width > 0 && height > 0) {
    canvas
      .getContext('2d')
      ?.putImageData(new ImageData(pixels, width, height), 0, 0);
  }
  return canvas;
}

/** Canvas de cada camada com pixels, por id. */
export function layerCanvases(
  nodes: LayerNode[],
): Map<number, HTMLCanvasElement> {
  const map = new Map<number, HTMLCanvasElement>();
  for (const node of nodes) {
    if (node.pixels && node.width > 0 && node.height > 0) {
      map.set(node.id, pixelsToCanvas(node.pixels, node.width, node.height));
    }
  }
  return map;
}

/**
 * Recompõe a imagem desenhando as camadas visíveis de baixo para cima, com
 * opacidade e os modos de mesclagem que o canvas conhece. Efeitos, ajustes e
 * máscaras de recorte não entram.
 */
export function composeLayers(
  nodes: LayerNode[],
  rootIds: number[],
  canvases: Map<number, HTMLCanvasElement>,
  width: number,
  height: number,
): HTMLCanvasElement {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const out = document.createElement('canvas');
  out.width = width;
  out.height = height;

  const draw = (
    target: CanvasRenderingContext2D,
    ids: number[],
    alpha: number,
  ) => {
    for (const id of ids) {
      const node = byId.get(id);
      if (!node || node.hidden || node.opacity <= 0) continue;
      if (node.isGroup) {
        if (node.blendMode === 'pass through') {
          draw(target, node.children, alpha * node.opacity);
          continue;
        }
        const temp = document.createElement('canvas');
        temp.width = width;
        temp.height = height;
        const tctx = temp.getContext('2d');
        if (!tctx) continue;
        draw(tctx, node.children, 1);
        target.globalAlpha = alpha * node.opacity;
        target.globalCompositeOperation = blendToCanvas(node.blendMode);
        target.drawImage(temp, 0, 0);
      } else {
        const canvas = canvases.get(id);
        if (!canvas) continue;
        target.globalAlpha = alpha * node.opacity;
        target.globalCompositeOperation = blendToCanvas(node.blendMode);
        target.drawImage(canvas, node.left, node.top);
      }
      target.globalAlpha = 1;
      target.globalCompositeOperation = 'source-over';
    }
  };

  const ctx = out.getContext('2d');
  if (ctx) draw(ctx, rootIds, 1);
  return out;
}

export const canvasToPng = (canvas: HTMLCanvasElement): Promise<Blob> =>
  new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('PNG vazio'))),
      'image/png',
    ),
  );
