/** Desenho do favicon num canvas (só roda no navegador). */
import { cornerRadius, type Shape } from './lib';

export type Mode = 'texto' | 'emoji' | 'imagem';
export type FontChoice = 'sans' | 'serif' | 'mono' | 'titulo';
export type Fit = 'cover' | 'contain';

export interface Design {
  mode: Mode;
  text: string;
  emoji: string;
  font: FontChoice;
  bold: boolean;
  textColor: string;
  background: string;
  transparent: boolean;
  shape: Shape;
  /** Tamanho do conteúdo em relação ao ícone, de 0,3 a 1. */
  scale: number;
  image: HTMLImageElement | null;
  fit: Fit;
}

export const FONT_FAMILIES: Record<FontChoice, string> = {
  sans: '"Roboto Variable", system-ui, -apple-system, "Segoe UI", sans-serif',
  titulo: '"Montserrat Variable", system-ui, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
};

const EMOJI_FONT =
  '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

function shapePath(ctx: CanvasRenderingContext2D, shape: Shape, size: number) {
  const r = cornerRadius(shape, size);
  ctx.beginPath();
  if (r === 0) ctx.rect(0, 0, size, size);
  else ctx.roundRect(0, 0, size, size, r);
  ctx.closePath();
}

function drawGlyphs(
  ctx: CanvasRenderingContext2D,
  text: string,
  family: string,
  weight: number,
  color: string,
  size: number,
  scale: number,
) {
  const box = size * scale;
  let fontSize = box;
  ctx.font = `${weight} ${fontSize}px ${family}`;
  let m = ctx.measureText(text);
  const width = m.width;
  const height = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  const fit = Math.min(box / Math.max(width, 1), box / Math.max(height, 1), 1);
  fontSize *= fit;
  ctx.font = `${weight} ${fontSize}px ${family}`;
  m = ctx.measureText(text);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  // Centraliza pela caixa real do desenho, não pela linha de base.
  const y =
    size / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
  const x = size / 2 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2;
  ctx.fillText(text, x, y);
}

/** Desenha o design num canvas `size`×`size`. */
export function drawFavicon(
  canvas: HTMLCanvasElement,
  design: Design,
  size: number,
  forceBackground = false,
) {
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, size, size);
  ctx.imageSmoothingQuality = 'high';

  const solid = forceBackground || !design.transparent;
  if (forceBackground) {
    // Ícone da Apple não aceita transparência nem cantos: fundo cheio.
    ctx.fillStyle = design.transparent ? '#ffffff' : design.background;
    ctx.fillRect(0, 0, size, size);
  } else {
    shapePath(ctx, design.shape, size);
    if (solid) {
      ctx.fillStyle = design.background;
      ctx.fill();
    }
    ctx.save();
    ctx.clip();
  }

  if (design.mode === 'imagem' && design.image) {
    const img = design.image;
    const box = size * design.scale;
    const ratio =
      design.fit === 'cover'
        ? Math.max(box / img.naturalWidth, box / img.naturalHeight)
        : Math.min(box / img.naturalWidth, box / img.naturalHeight);
    const w = img.naturalWidth * ratio;
    const h = img.naturalHeight * ratio;
    if (design.fit === 'cover') {
      ctx.save();
      ctx.beginPath();
      ctx.rect((size - box) / 2, (size - box) / 2, box, box);
      ctx.clip();
      ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
      ctx.restore();
    } else {
      ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
    }
  } else if (design.mode === 'emoji' && design.emoji) {
    drawGlyphs(
      ctx,
      design.emoji,
      EMOJI_FONT,
      400,
      '#000000',
      size,
      design.scale,
    );
  } else if (design.mode === 'texto' && design.text) {
    drawGlyphs(
      ctx,
      design.text,
      FONT_FAMILIES[design.font],
      design.bold ? 800 : 500,
      design.textColor,
      size,
      design.scale,
    );
  }

  if (!forceBackground) ctx.restore();
}

export function canvasToPng(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Falha ao gerar o PNG.'));
        return;
      }
      blob.arrayBuffer().then((buf) => resolve(new Uint8Array(buf)), reject);
    }, 'image/png');
  });
}

/** Garante que a fonte escolhida está carregada antes de desenhar. */
export async function ensureFont(design: Design) {
  if (design.mode !== 'texto' || !document.fonts) return;
  try {
    await document.fonts.load(
      `${design.bold ? 800 : 500} 64px ${FONT_FAMILIES[design.font]}`,
      design.text,
    );
  } catch {
    // Sem a fonte, o navegador usa a próxima da lista.
  }
}
