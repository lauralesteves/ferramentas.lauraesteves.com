/** Conversões e utilidades de cor compartilhadas pelas ferramentas de design. */

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

export interface Hsl {
  h: number;
  s: number;
  l: number;
}

export interface Oklch {
  l: number;
  c: number;
  h: number;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const round = (value: number, decimals = 0) => {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
};

/** Normaliza `#abc`, `abc`, `#aabbcc` ou `#aabbccdd` para `#aabbcc` (minúsculo). */
export function normalizeHex(input: string): string | null {
  const raw = input.trim().replace(/^#/, '').toLowerCase();
  if (/^[0-9a-f]{3,4}$/.test(raw)) {
    return `#${raw
      .slice(0, 3)
      .split('')
      .map((c) => c + c)
      .join('')}`;
  }
  if (/^[0-9a-f]{6}([0-9a-f]{2})?$/.test(raw)) return `#${raw.slice(0, 6)}`;
  return null;
}

export function hexToRgb(input: string): Rgb | null {
  const hex = normalizeHex(input);
  if (!hex) return null;
  return {
    r: Number.parseInt(hex.slice(1, 3), 16),
    g: Number.parseInt(hex.slice(3, 5), 16),
    b: Number.parseInt(hex.slice(5, 7), 16),
  };
}

export function rgbToHex({ r, g, b }: Rgb): string {
  return `#${[r, g, b]
    .map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0'))
    .join('')}`;
}

export function rgbToHsl({ r, g, b }: Rgb): Hsl {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0;
  let s = 0;
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: s * 100, l: l * 100 };
}

export function hslToRgb({ h, s, l }: Hsl): Rgb {
  const hn = ((h % 360) + 360) % 360;
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;
  let rgb: [number, number, number];
  if (hn < 60) rgb = [c, x, 0];
  else if (hn < 120) rgb = [x, c, 0];
  else if (hn < 180) rgb = [0, c, x];
  else if (hn < 240) rgb = [0, x, c];
  else if (hn < 300) rgb = [x, 0, c];
  else rgb = [c, 0, x];
  return {
    r: Math.round((rgb[0] + m) * 255),
    g: Math.round((rgb[1] + m) * 255),
    b: Math.round((rgb[2] + m) * 255),
  };
}

const toLinear = (channel: number) => {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

const fromLinear = (value: number) => {
  const v =
    value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055;
  return clamp(Math.round(v * 255), 0, 255);
};

export function rgbToOklch({ r, g, b }: Rgb): Oklch {
  const lr = toLinear(r);
  const lg = toLinear(g);
  const lb = toLinear(b);
  const l = Math.cbrt(
    0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb,
  );
  const m = Math.cbrt(
    0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb,
  );
  const s = Math.cbrt(
    0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb,
  );
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = Math.sqrt(A * A + B * B);
  let H = (Math.atan2(B, A) * 180) / Math.PI;
  if (H < 0) H += 360;
  return { l: L, c: C, h: C < 1e-4 ? 0 : H };
}

export function oklchToRgb({ l, c, h }: Oklch): Rgb {
  const hr = (h * Math.PI) / 180;
  const A = c * Math.cos(hr);
  const B = c * Math.sin(hr);
  const l_ = (l + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m_ = (l - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s_ = (l - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return {
    r: fromLinear(4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_),
    g: fromLinear(-1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_),
    b: fromLinear(-0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_),
  };
}

export const formatRgb = ({ r, g, b }: Rgb) => `rgb(${r}, ${g}, ${b})`;

export const formatHsl = ({ h, s, l }: Hsl) =>
  `hsl(${round(h)}, ${round(s)}%, ${round(l)}%)`;

export const formatOklch = ({ l, c, h }: Oklch) =>
  `oklch(${round(l * 100, 1)}% ${round(c, 3)} ${round(h, 1)})`;

/** Luminância relativa (WCAG 2.x). */
export function luminance({ r, g, b }: Rgb): number {
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/** Razão de contraste WCAG entre duas cores (1 a 21). */
export function contrastRatio(a: Rgb, b: Rgb): number {
  const la = luminance(a);
  const lb = luminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

export interface WcagRating {
  ratio: number;
  aaNormal: boolean;
  aaLarge: boolean;
  aaaNormal: boolean;
  aaaLarge: boolean;
}

export function wcag(a: Rgb, b: Rgb): WcagRating {
  const ratio = contrastRatio(a, b);
  return {
    ratio,
    aaNormal: ratio >= 4.5,
    aaLarge: ratio >= 3,
    aaaNormal: ratio >= 7,
    aaaLarge: ratio >= 4.5,
  };
}

/** Cor de texto (preto ou branco) mais legível sobre o fundo. */
export function readableOn(bg: Rgb): '#000000' | '#ffffff' {
  const black = contrastRatio(bg, { r: 0, g: 0, b: 0 });
  const white = contrastRatio(bg, { r: 255, g: 255, b: 255 });
  return black >= white ? '#000000' : '#ffffff';
}

/**
 * Lê uma cor em HEX, `rgb()`, `hsl()` ou `oklch()`. Retorna `null` se não
 * reconhecer o formato.
 */
export function parseColor(input: string): Rgb | null {
  const text = input.trim().toLowerCase();
  if (text === '') return null;
  const hex = hexToRgb(text);
  if (hex) return hex;
  const nums = (body: string) =>
    body
      .split(/[\s,/]+/)
      .filter(Boolean)
      .map((part) => ({
        value: Number.parseFloat(part),
        percent: part.endsWith('%'),
      }));
  const fn = text.match(/^(rgba?|hsla?|oklch)\(([^)]*)\)$/);
  if (!fn) {
    const bare = text
      .split(/[\s,]+/)
      .filter(Boolean)
      .map(Number);
    if (
      bare.length === 3 &&
      bare.every((n) => Number.isFinite(n) && n >= 0 && n <= 255)
    ) {
      return {
        r: Math.round(bare[0]),
        g: Math.round(bare[1]),
        b: Math.round(bare[2]),
      };
    }
    return null;
  }
  const parts = nums(fn[2]);
  if (
    parts.length < 3 ||
    parts.slice(0, 3).some((p) => !Number.isFinite(p.value))
  )
    return null;
  const [p1, p2, p3] = parts;
  if (fn[1].startsWith('rgb')) {
    const ch = (p: { value: number; percent: boolean }) =>
      clamp(Math.round(p.percent ? (p.value / 100) * 255 : p.value), 0, 255);
    return { r: ch(p1), g: ch(p2), b: ch(p3) };
  }
  if (fn[1].startsWith('hsl')) {
    return hslToRgb({ h: p1.value, s: p2.value, l: p3.value });
  }
  const l = p1.percent ? p1.value / 100 : p1.value;
  const c = p2.percent ? (p2.value / 100) * 0.4 : p2.value;
  return oklchToRgb({ l, c, h: p3.value });
}

/** Gira o matiz mantendo saturação e luminosidade. */
export function rotateHue(rgb: Rgb, degrees: number): Rgb {
  const hsl = rgbToHsl(rgb);
  return hslToRgb({ ...hsl, h: (hsl.h + degrees + 360) % 360 });
}

export function randomHex(random: () => number = Math.random): string {
  return rgbToHex({
    r: Math.floor(random() * 256),
    g: Math.floor(random() * 256),
    b: Math.floor(random() * 256),
  });
}
