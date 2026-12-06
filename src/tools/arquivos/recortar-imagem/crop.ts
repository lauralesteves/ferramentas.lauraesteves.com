/** Geometria pura da seleção de recorte (em pixels da imagem original). */

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type Handle = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

export const HANDLES: Handle[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];

export interface AspectPreset {
  id: string;
  label: string;
  /** Largura ÷ altura; null = livre. */
  ratio: number | null;
}

export const ASPECT_PRESETS: AspectPreset[] = [
  { id: 'livre', label: 'Livre', ratio: null },
  { id: '1:1', label: '1:1', ratio: 1 },
  { id: '4:3', label: '4:3', ratio: 4 / 3 },
  { id: '16:9', label: '16:9', ratio: 16 / 9 },
  { id: '9:16', label: '9:16', ratio: 9 / 16 },
  { id: '3:4', label: '3:4', ratio: 3 / 4 },
];

const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));

/** Arredonda e mantém o retângulo dentro da imagem, com pelo menos 1 px. */
export function clampRect(r: Rect, W: number, H: number): Rect {
  const width = clamp(Math.round(r.width) || 1, 1, W);
  const height = clamp(Math.round(r.height) || 1, 1, H);
  const x = clamp(Math.round(r.x) || 0, 0, W - width);
  const y = clamp(Math.round(r.y) || 0, 0, H - height);
  return { x, y, width, height };
}

/** Arrasta a seleção inteira sem mudar o tamanho. */
export function moveRect(
  r: Rect,
  dx: number,
  dy: number,
  W: number,
  H: number,
): Rect {
  return clampRect({ ...r, x: r.x + dx, y: r.y + dy }, W, H);
}

/** Maior retângulo centralizado com a proporção pedida (ou a imagem toda). */
export function fitAspect(W: number, H: number, ratio: number | null): Rect {
  if (!ratio) return { x: 0, y: 0, width: W, height: H };
  let width = W;
  let height = W / ratio;
  if (height > H) {
    height = H;
    width = H * ratio;
  }
  return clampRect(
    { x: (W - width) / 2, y: (H - height) / 2, width, height },
    W,
    H,
  );
}

/**
 * Redimensiona puxando uma alça. `dx`/`dy` são o deslocamento desde o
 * início do arraste. O lado oposto à alça fica parado.
 */
export function resizeRect(
  start: Rect,
  handle: Handle,
  dx: number,
  dy: number,
  W: number,
  H: number,
  ratio: number | null,
): Rect {
  let left = start.x;
  let top = start.y;
  let right = start.x + start.width;
  let bottom = start.y + start.height;
  const hasN = handle.includes('n');
  const hasS = handle.includes('s');
  const hasW = handle.includes('w');
  const hasE = handle.includes('e');

  if (!ratio) {
    if (hasW) left = clamp(left + dx, 0, right - 1);
    if (hasE) right = clamp(right + dx, left + 1, W);
    if (hasN) top = clamp(top + dy, 0, bottom - 1);
    if (hasS) bottom = clamp(bottom + dy, top + 1, H);
    return clampRect(
      { x: left, y: top, width: right - left, height: bottom - top },
      W,
      H,
    );
  }

  const corner = (hasN || hasS) && (hasW || hasE);
  if (corner) {
    const propW = hasE ? start.width + dx : start.width - dx;
    const propH = hasS ? start.height + dy : start.height - dy;
    let width = Math.max(1, propW);
    let height = Math.max(1, propH);
    if (width / ratio > height) height = width / ratio;
    else width = height * ratio;
    const maxW = hasE ? W - left : right;
    const maxH = hasS ? H - top : bottom;
    if (width > maxW) {
      width = maxW;
      height = width / ratio;
    }
    if (height > maxH) {
      height = maxH;
      width = height * ratio;
    }
    const x = hasE ? left : right - width;
    const y = hasS ? top : bottom - height;
    return clampRect({ x, y, width, height }, W, H);
  }

  if (hasE || hasW) {
    const maxW = Math.min(hasE ? W - left : right, H * ratio);
    const width = clamp(hasE ? start.width + dx : start.width - dx, 1, maxW);
    const height = width / ratio;
    const cy = start.y + start.height / 2;
    const y = clamp(cy - height / 2, 0, H - height);
    const x = hasE ? left : right - width;
    return clampRect({ x, y, width, height }, W, H);
  }

  const maxH = Math.min(hasS ? H - top : bottom, W / ratio);
  const height = clamp(hasS ? start.height + dy : start.height - dy, 1, maxH);
  const width = height * ratio;
  const cx = start.x + start.width / 2;
  const x = clamp(cx - width / 2, 0, W - width);
  const y = hasS ? top : bottom - height;
  return clampRect({ x, y, width, height }, W, H);
}

/** Seleção nova desenhada de um ponto `a` até um ponto `b`. */
export function rectFromPoints(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  W: number,
  H: number,
  ratio: number | null,
): Rect {
  const sx = clamp(ax, 0, W);
  const sy = clamp(ay, 0, H);
  const ex = clamp(bx, 0, W);
  const ey = clamp(by, 0, H);
  let width = Math.abs(ex - sx);
  let height = Math.abs(ey - sy);
  const dirX = ex >= sx ? 1 : -1;
  const dirY = ey >= sy ? 1 : -1;
  if (ratio) {
    if (width / ratio > height) height = width / ratio;
    else width = height * ratio;
    const maxW = dirX > 0 ? W - sx : sx;
    const maxH = dirY > 0 ? H - sy : sy;
    if (width > maxW) {
      width = maxW;
      height = width / ratio;
    }
    if (height > maxH) {
      height = maxH;
      width = height * ratio;
    }
  }
  return clampRect(
    {
      x: dirX > 0 ? sx : sx - width,
      y: dirY > 0 ? sy : sy - height,
      width,
      height,
    },
    W,
    H,
  );
}

/** Aplica a proporção a partir de um campo editado (largura ou altura). */
export function setDimension(
  r: Rect,
  field: 'width' | 'height',
  value: number,
  W: number,
  H: number,
  ratio: number | null,
): Rect {
  if (!Number.isFinite(value) || value < 1) return r;
  if (!ratio) return clampRect({ ...r, [field]: value }, W, H);
  let width = field === 'width' ? value : value * ratio;
  let height = field === 'height' ? value : value / ratio;
  if (width > W) {
    width = W;
    height = W / ratio;
  }
  if (height > H) {
    height = H;
    width = H * ratio;
  }
  return clampRect({ ...r, width, height }, W, H);
}
