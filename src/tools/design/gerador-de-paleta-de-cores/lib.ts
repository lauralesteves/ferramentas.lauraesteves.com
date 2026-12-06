import {
  type Hsl,
  hslToRgb,
  type Rgb,
  rgbToHex,
  rgbToHsl,
} from '../_shared/color';

export type Harmony =
  | 'complementar'
  | 'analoga'
  | 'triade'
  | 'tetrade'
  | 'dividida'
  | 'monocromatica';

export const HARMONIES: { value: Harmony; label: string; hint: string }[] = [
  {
    value: 'complementar',
    label: 'Complementar',
    hint: 'A cor e a oposta no círculo cromático (180°), com variações de luz.',
  },
  {
    value: 'analoga',
    label: 'Análoga',
    hint: 'Vizinhas no círculo (±20° e ±40°): combinação calma e coesa.',
  },
  {
    value: 'triade',
    label: 'Tríade',
    hint: 'Três cores a 120° uma da outra: vibrante e equilibrada.',
  },
  {
    value: 'tetrade',
    label: 'Tétrade',
    hint: 'Quatro cores a 90°: rica, pede uma cor dominante.',
  },
  {
    value: 'dividida',
    label: 'Complementar dividida',
    hint: 'A cor e as duas vizinhas da oposta (150° e 210°).',
  },
  {
    value: 'monocromatica',
    label: 'Monocromática',
    hint: 'Mesmo matiz, variando a luminosidade.',
  },
];

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

const shift = (hsl: Hsl, dh: number, dl = 0): string =>
  rgbToHex(
    hslToRgb({
      h: (hsl.h + dh + 360) % 360,
      s: hsl.s,
      l: clamp(hsl.l + dl, 5, 95),
    }),
  );

const brightness = (hex: string) => {
  const n = Number.parseInt(hex.slice(1), 16);
  return (
    ((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114
  );
};

/** Gera a paleta (em HEX, sem repetições) a partir da cor base. */
export function palette(base: Rgb, harmony: Harmony): string[] {
  return [...new Set(rawPalette(base, harmony))];
}

function rawPalette(base: Rgb, harmony: Harmony): string[] {
  const hsl = rgbToHsl(base);
  const baseHex = rgbToHex(base);
  switch (harmony) {
    case 'complementar':
      return [
        baseHex,
        shift(hsl, 0, -20),
        shift(hsl, 180),
        shift(hsl, 180, 20),
        shift(hsl, 180, -20),
      ];
    case 'analoga':
      return [
        shift(hsl, -40),
        shift(hsl, -20),
        baseHex,
        shift(hsl, 20),
        shift(hsl, 40),
      ];
    case 'triade':
      return [baseHex, shift(hsl, 120), shift(hsl, 240)];
    case 'tetrade':
      return [baseHex, shift(hsl, 90), shift(hsl, 180), shift(hsl, 270)];
    case 'dividida':
      return [baseHex, shift(hsl, 150), shift(hsl, 210)];
    case 'monocromatica': {
      const out = [baseHex];
      for (const d of [-30, -15, 15, 30]) {
        // Se passar do limite (cor muito clara ou escura), espelha para o outro lado.
        let l = hsl.l + d;
        if (l < 5 || l > 95) l = hsl.l - d * 1.5;
        out.push(rgbToHex(hslToRgb({ ...hsl, l: clamp(l, 3, 97) })));
      }
      return [...new Set(out)].sort((a, b) => brightness(b) - brightness(a));
    }
  }
}

export type ExportFormat = 'css' | 'scss' | 'json' | 'tailwind';

export const EXPORT_FORMATS: { value: ExportFormat; label: string }[] = [
  { value: 'css', label: 'CSS' },
  { value: 'scss', label: 'SCSS' },
  { value: 'tailwind', label: 'Tailwind 4' },
  { value: 'json', label: 'JSON' },
];

export function exportPalette(
  colors: string[],
  format: ExportFormat,
  prefix = 'cor',
): string {
  const name =
    prefix
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-') || 'cor';
  const items = colors.map((hex, i) => ({ key: `${name}-${i + 1}`, hex }));
  switch (format) {
    case 'css':
      return `:root {\n${items.map((c) => `  --${c.key}: ${c.hex};`).join('\n')}\n}`;
    case 'scss':
      return items.map((c) => `$${c.key}: ${c.hex};`).join('\n');
    case 'json':
      return JSON.stringify(
        Object.fromEntries(items.map((c) => [c.key, c.hex])),
        null,
        2,
      );
    case 'tailwind':
      return `@theme {\n${items.map((c) => `  --color-${c.key}: ${c.hex};`).join('\n')}\n}`;
  }
}
