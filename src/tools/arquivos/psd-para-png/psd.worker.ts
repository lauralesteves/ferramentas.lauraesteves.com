import { initializeCanvas, type Layer, readPsd } from 'ag-psd';
import {
  applyMask,
  flattenLayers,
  type LayerLike,
  type LayerNode,
  type Pixels,
  to8bit,
} from './psd-lib';

export interface PsdResult {
  ok: true;
  width: number;
  height: number;
  colorMode: number;
  bitsPerChannel: number;
  composite: Pixels | null;
  nodes: LayerNode[];
  rootIds: number[];
}

export interface PsdFailure {
  ok: false;
  message: string;
}

initializeCanvas(
  (width, height) =>
    new OffscreenCanvas(width, height) as unknown as HTMLCanvasElement,
  (width, height) => new ImageData(width, height),
);

interface WorkerScope {
  onmessage: ((event: MessageEvent<ArrayBuffer>) => void) | null;
  postMessage: (message: unknown, transfer?: Transferable[]) => void;
}

const ctx = self as unknown as WorkerScope;

ctx.onmessage = (event: MessageEvent<ArrayBuffer>) => {
  try {
    const psd = readPsd(event.data, {
      useImageData: true,
      skipThumbnail: true,
      skipLinkedFilesData: true,
    });

    const getPixels = (raw: LayerLike): Pixels | undefined => {
      const layer = raw as Layer;
      if (!layer.imageData) return undefined;
      const pixels = to8bit(layer.imageData.data);
      const mask = layer.mask;
      if (mask?.imageData && !mask.disabled) {
        const left = mask.left ?? 0;
        const top = mask.top ?? 0;
        applyMask(
          pixels,
          {
            left: layer.left ?? 0,
            top: layer.top ?? 0,
            width: layer.imageData.width,
            height: layer.imageData.height,
          },
          to8bit(mask.imageData.data),
          {
            left,
            top,
            width: mask.imageData.width,
            height: mask.imageData.height,
          },
          mask.defaultColor ?? 0,
        );
      }
      return pixels;
    };

    const { nodes, rootIds } = flattenLayers(
      (psd.children ?? []) as LayerLike[],
      getPixels,
    );
    const composite = psd.imageData ? to8bit(psd.imageData.data) : null;
    const result: PsdResult = {
      ok: true,
      width: psd.width,
      height: psd.height,
      colorMode: psd.colorMode ?? 3,
      bitsPerChannel: psd.bitsPerChannel ?? 8,
      composite,
      nodes,
      rootIds,
    };
    const transfer: ArrayBuffer[] = [];
    if (composite) transfer.push(composite.buffer);
    for (const n of nodes) if (n.pixels) transfer.push(n.pixels.buffer);
    ctx.postMessage(result, transfer);
  } catch (error) {
    const failure: PsdFailure = {
      ok: false,
      message: error instanceof Error ? error.message : String(error),
    };
    ctx.postMessage(failure);
  }
};
