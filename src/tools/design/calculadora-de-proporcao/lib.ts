/** Máximo divisor comum (inteiros positivos). */
export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y) [x, y] = [y, x % y];
  return x;
}

/**
 * Simplifica uma proporção. Aceita decimais (1,85 : 1 → 37 : 20).
 * Retorna `null` se algum lado não for positivo.
 */
export function simplify(w: number, h: number): [number, number] | null {
  if (!(w > 0) || !(h > 0) || !Number.isFinite(w) || !Number.isFinite(h)) {
    return null;
  }
  const decimals = Math.min(4, Math.max(decimalPlaces(w), decimalPlaces(h)));
  const factor = 10 ** decimals;
  const iw = Math.round(w * factor);
  const ih = Math.round(h * factor);
  const d = gcd(iw, ih);
  return [iw / d, ih / d];
}

function decimalPlaces(n: number): number {
  const s = String(n);
  if (s.includes('e-')) return 4;
  const i = s.indexOf('.');
  return i === -1 ? 0 : s.length - i - 1;
}

/** Altura para uma largura, mantendo a proporção rw:rh. */
export const heightFor = (width: number, rw: number, rh: number) =>
  (width * rh) / rw;

/** Largura para uma altura, mantendo a proporção rw:rh. */
export const widthFor = (height: number, rw: number, rh: number) =>
  (height * rw) / rh;

export const PRESETS: { label: string; w: number; h: number; use: string }[] = [
  { label: '16:9', w: 16, h: 9, use: 'Vídeo, TVs e monitores' },
  { label: '4:3', w: 4, h: 3, use: 'Fotos e telas antigas' },
  { label: '1:1', w: 1, h: 1, use: 'Feed quadrado' },
  { label: '9:16', w: 9, h: 16, use: 'Stories e vídeos verticais' },
  { label: '21:9', w: 21, h: 9, use: 'Ultrawide e cinema' },
  { label: '3:2', w: 3, h: 2, use: 'Câmeras fotográficas' },
  { label: '4:5', w: 4, h: 5, use: 'Retrato em redes sociais' },
];

/**
 * Nome comercial mais próximo (até 2% de diferença): 1366×768 vira "≈ 16:9".
 * Retorna `null` se nenhuma bater.
 */
export function closestPreset(
  w: number,
  h: number,
): { label: string; exact: boolean } | null {
  if (!(w > 0) || !(h > 0)) return null;
  const ratio = w / h;
  let best: { label: string; diff: number } | null = null;
  for (const p of PRESETS) {
    const diff = Math.abs(ratio - p.w / p.h) / (p.w / p.h);
    if (!best || diff < best.diff) best = { label: p.label, diff };
  }
  if (!best || best.diff > 0.02) return null;
  return { label: best.label, exact: best.diff < 1e-9 };
}

/** Larguras comuns com a altura correspondente na proporção. */
export function commonSizes(
  rw: number,
  rh: number,
): { w: number; h: number }[] {
  if (!(rw > 0) || !(rh > 0)) return [];
  const portrait = rh > rw;
  const bases = [480, 720, 1080, 1440, 2160];
  return bases.map((b) =>
    portrait
      ? { w: b, h: Math.round(heightFor(b, rw, rh)) }
      : { w: Math.round(widthFor(b, rw, rh)), h: b },
  );
}
