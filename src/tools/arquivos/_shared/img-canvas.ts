/**
 * Decodificação e geração de imagens com canvas. Tudo acontece no navegador:
 * nenhum arquivo é enviado para lugar nenhum.
 */
import type { OutputMime } from './img-core';

export interface DecodedImage {
  source: CanvasImageSource;
  width: number;
  height: number;
  close: () => void;
}

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface RenderOptions {
  width: number;
  height: number;
  type: OutputMime;
  /** 0 a 1, só para JPG e WebP. */
  quality?: number;
  /** Cor de fundo; JPG sem cor usa branco. */
  background?: string | null;
  /** Trecho da imagem de origem (em px) a desenhar. */
  crop?: CropRect;
}

const OPEN_ERROR =
  'Não foi possível abrir esta imagem. O formato pode não ser suportado pelo navegador.';

/** Abre um arquivo de imagem como fonte de canvas. */
export async function decodeImage(blob: Blob): Promise<DecodedImage> {
  if (
    typeof createImageBitmap === 'function' &&
    blob.type !== 'image/svg+xml'
  ) {
    try {
      const bitmap = await createImageBitmap(blob);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        close: () => bitmap.close(),
      };
    } catch {
      // cai para <img>, que entende alguns formatos a mais
    }
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    if (!img.naturalWidth || !img.naturalHeight) throw new Error(OPEN_ERROR);
    return {
      source: img,
      width: img.naturalWidth,
      height: img.naturalHeight,
      close: () => URL.revokeObjectURL(url),
    };
  } catch {
    URL.revokeObjectURL(url);
    throw new Error(OPEN_ERROR);
  }
}

type AnyCanvas = OffscreenCanvas | HTMLCanvasElement;
type AnyContext = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;

function makeCanvas(width: number, height: number): AnyCanvas {
  if (typeof OffscreenCanvas === 'function') {
    return new OffscreenCanvas(width, height);
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function context(canvas: AnyCanvas): AnyContext {
  const ctx = canvas.getContext('2d') as AnyContext | null;
  if (!ctx)
    throw new Error('Seu navegador não liberou o canvas para desenhar.');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  return ctx;
}

async function toBlob(
  canvas: AnyCanvas,
  type: OutputMime,
  quality?: number,
): Promise<Blob> {
  let blob: Blob | null;
  if ('convertToBlob' in canvas) {
    blob = await canvas.convertToBlob({ type, quality }).catch(() => null);
  } else {
    blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, type, quality),
    );
  }
  if (!blob || blob.size === 0) {
    throw new Error(
      'O navegador não conseguiu gerar a imagem. Ela pode ser grande demais.',
    );
  }
  if (blob.type !== type) {
    throw new Error(
      type === 'image/webp'
        ? 'Seu navegador não sabe gerar WebP. Escolha JPG ou PNG.'
        : 'Seu navegador não sabe gerar esse formato.',
    );
  }
  return blob;
}

/**
 * Desenha `image` (ou o trecho `crop`) em `width × height` e codifica no
 * formato pedido. Reduções grandes são feitas em etapas de metade para
 * evitar serrilhado.
 */
export async function renderImage(
  image: DecodedImage,
  opts: RenderOptions,
): Promise<Blob> {
  const { width, height } = opts;
  let source: CanvasImageSource = image.source;
  let sx = opts.crop?.x ?? 0;
  let sy = opts.crop?.y ?? 0;
  let sw = opts.crop?.width ?? image.width;
  let sh = opts.crop?.height ?? image.height;

  while (sw >= width * 2 && sh >= height * 2) {
    const nw = Math.ceil(sw / 2);
    const nh = Math.ceil(sh / 2);
    const step = makeCanvas(nw, nh);
    context(step).drawImage(source, sx, sy, sw, sh, 0, 0, nw, nh);
    source = step;
    sx = 0;
    sy = 0;
    sw = nw;
    sh = nh;
  }

  const canvas = makeCanvas(width, height);
  const ctx = context(canvas);
  const background =
    opts.background ?? (opts.type === 'image/jpeg' ? '#ffffff' : null);
  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, width, height);
  const quality =
    opts.type === 'image/png' || opts.quality === undefined
      ? undefined
      : Math.min(1, Math.max(0.01, opts.quality));
  return toBlob(canvas, opts.type, quality);
}

/** Junta vários arquivos num .zip (sem recomprimir: imagens já são comprimidas). */
export async function zipFiles(
  files: { name: string; blob: Blob }[],
): Promise<Blob> {
  const { zipSync } = await import('fflate');
  const entries: Record<string, Uint8Array> = {};
  for (const file of files) {
    entries[file.name] = new Uint8Array(await file.blob.arrayBuffer());
  }
  const data = zipSync(entries, { level: 0 });
  return new Blob([data as Uint8Array<ArrayBuffer>], {
    type: 'application/zip',
  });
}
