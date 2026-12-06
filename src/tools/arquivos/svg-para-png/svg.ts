/** Leitura e ajuste de SVG em texto (sem DOM, para dar para testar). */

/** Tamanho padrão de SVG sem largura, altura nem viewBox (igual ao navegador). */
export const DEFAULT_SVG_SIZE = { width: 300, height: 150 };

/** Pixels CSS por unidade (96 px por polegada, como nos navegadores). */
const UNIT_PX: Record<string, number> = {
  '': 1,
  px: 1,
  mm: 96 / 25.4,
  cm: 96 / 2.54,
  q: 96 / 101.6,
  pt: 96 / 72,
  pc: 16,
  in: 96,
};

const OPEN_TAG = /<svg\b[^>]*>/i;

/** Primeira tag `<svg …>` do texto, ou null. */
export function svgOpenTag(text: string): string | null {
  return text.match(OPEN_TAG)?.[0] ?? null;
}

export function looksLikeSvg(text: string): boolean {
  return svgOpenTag(text) !== null && /<\/svg\s*>|\/>\s*$/i.test(text.trim());
}

function attr(tag: string, name: string): string | null {
  const re = new RegExp(`\\s${name}\\s*=\\s*(["'])(.*?)\\1`, 'i');
  return tag.match(re)?.[2] ?? null;
}

/** Converte `10cm`, `200`, `50.5px` em px. Porcentagens e `em` dão null. */
export function lengthToPx(value: string | null): number | null {
  if (!value) return null;
  const m = value.trim().match(/^([0-9]*\.?[0-9]+(?:e[+-]?\d+)?)\s*([a-z]*)$/i);
  if (!m) return null;
  const factor = UNIT_PX[m[2].toLowerCase()];
  if (factor === undefined) return null;
  const px = Number(m[1]) * factor;
  return px > 0 ? px : null;
}

export function parseViewBox(
  value: string | null,
): { width: number; height: number } | null {
  if (!value) return null;
  const parts = value
    .trim()
    .split(/[\s,]+/)
    .map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) return null;
  const [, , width, height] = parts;
  return width > 0 && height > 0 ? { width, height } : null;
}

/** Tamanho natural do SVG em px (largura/altura, viewBox ou padrão). */
export function parseSvgSize(text: string): {
  width: number;
  height: number;
} {
  const tag = svgOpenTag(text);
  if (!tag) return DEFAULT_SVG_SIZE;
  const w = lengthToPx(attr(tag, 'width'));
  const h = lengthToPx(attr(tag, 'height'));
  const box = parseViewBox(attr(tag, 'viewBox'));
  if (w && h) return { width: w, height: h };
  if (box) {
    if (w) return { width: w, height: (w * box.height) / box.width };
    if (h) return { width: (h * box.width) / box.height, height: h };
    return box;
  }
  return {
    width: w ?? DEFAULT_SVG_SIZE.width,
    height: h ?? DEFAULT_SVG_SIZE.height,
  };
}

/**
 * Reescreve a tag `<svg>` com largura e altura exatas, garantindo `xmlns` e
 * `viewBox` (sem viewBox o desenho não acompanharia o novo tamanho).
 */
export function prepareSvg(
  text: string,
  width: number,
  height: number,
): string {
  const tag = svgOpenTag(text);
  if (!tag) return text;
  const natural = parseSvgSize(text);
  const selfClosing = /\/\s*>$/.test(tag);
  let inner = tag
    .replace(/^<svg\b/i, '')
    .replace(/\/?\s*>$/, '')
    .replace(/\s(width|height)\s*=\s*(["']).*?\2/gi, '');
  if (!/\sxmlns\s*=/.test(inner))
    inner += ' xmlns="http://www.w3.org/2000/svg"';
  if (!/\sviewBox\s*=/i.test(inner)) {
    inner += ` viewBox="0 0 ${round(natural.width)} ${round(natural.height)}"`;
  }
  if (!/\spreserveAspectRatio\s*=/i.test(inner)) {
    inner += ' preserveAspectRatio="none"';
  }
  const next = `<svg${inner} width="${round(width)}" height="${round(height)}"${selfClosing ? '/>' : '>'}`;
  return text.replace(tag, () => next);
}

const round = (n: number) => Math.round(n * 1000) / 1000;
