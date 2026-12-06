/** Regras puras compartilhadas pelas ferramentas de imagem (sem DOM). */

export type OutputMime = 'image/jpeg' | 'image/png' | 'image/webp';

export const MIME_EXT: Record<OutputMime, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export const MIME_LABEL: Record<OutputMime, string> = {
  'image/jpeg': 'JPG',
  'image/png': 'PNG',
  'image/webp': 'WebP',
};

/** Maior lado aceito pelos canvas dos navegadores mais comuns. */
export const MAX_SIDE = 16384;
/** Limite de área (em pixels) para não estourar a memória do navegador. */
export const MAX_AREA = 100_000_000;

/** Formato de saída equivalente ao arquivo original (GIF, BMP, AVIF… viram PNG). */
export function mimeForOriginal(fileType: string): OutputMime {
  const type = fileType.toLowerCase();
  if (type === 'image/jpeg' || type === 'image/jpg') return 'image/jpeg';
  if (type === 'image/webp') return 'image/webp';
  return 'image/png';
}

/** JPG e WebP aceitam qualidade; PNG é sem perdas. */
export const supportsQuality = (mime: OutputMime): boolean =>
  mime !== 'image/png';

/** JPG não tem transparência: o fundo precisa de uma cor. */
export const needsBackground = (mime: OutputMime): boolean =>
  mime === 'image/jpeg';

/** Troca (ou acrescenta) a extensão: `foto.png` → `foto.jpg`. */
export function replaceExtension(name: string, ext: string): string {
  const base = baseName(name);
  return `${base}.${ext}`;
}

/** Nome sem extensão; nunca vazio. */
export function baseName(name: string): string {
  const trimmed = name.trim();
  const dot = trimmed.lastIndexOf('.');
  const base = dot > 0 ? trimmed.slice(0, dot) : trimmed;
  return base || 'imagem';
}

/** `foto.png` + `-800x600` + `jpg` → `foto-800x600.jpg`. */
export function withSuffix(name: string, suffix: string, ext: string): string {
  return `${baseName(name)}${suffix}.${ext}`;
}

/** Garante nomes únicos dentro de um .zip: `a.jpg`, `a (2).jpg`, `a (3).jpg`. */
export function uniqueNames(names: string[]): string[] {
  const used = new Set<string>();
  return names.map((name) => {
    if (!used.has(name.toLowerCase())) {
      used.add(name.toLowerCase());
      return name;
    }
    const dot = name.lastIndexOf('.');
    const base = dot > 0 ? name.slice(0, dot) : name;
    const ext = dot > 0 ? name.slice(dot) : '';
    let n = 2;
    while (used.has(`${base} (${n})${ext}`.toLowerCase())) n += 1;
    const unique = `${base} (${n})${ext}`;
    used.add(unique.toLowerCase());
    return unique;
  });
}

/** Economia em %: positivo quando ficou menor, negativo quando cresceu. */
export function savingsPercent(before: number, after: number): number {
  if (!(before > 0) || !Number.isFinite(after)) return 0;
  return ((before - after) / before) * 100;
}

export type ResizeMode = 'pixels' | 'percent';

export interface ResizeOptions {
  mode: ResizeMode;
  /** Largura desejada em px (NaN = automática). */
  width: number;
  /** Altura desejada em px (NaN = automática). */
  height: number;
  /** Porcentagem do tamanho original (modo `percent`). */
  percent: number;
  /** Com proporção travada, largura e altura viram uma caixa máxima. */
  keepRatio: boolean;
}

const valid = (n: number) => Number.isFinite(n) && n > 0;

/** Calcula as dimensões finais de uma imagem `srcW × srcH`. */
export function computeResize(
  srcW: number,
  srcH: number,
  opts: ResizeOptions,
): { width: number; height: number } {
  const round = (n: number) => Math.max(1, Math.round(n));
  if (opts.mode === 'percent') {
    const p = valid(opts.percent) ? opts.percent : 100;
    return { width: round((srcW * p) / 100), height: round((srcH * p) / 100) };
  }
  const w = valid(opts.width) ? opts.width : Number.NaN;
  const h = valid(opts.height) ? opts.height : Number.NaN;
  if (!opts.keepRatio) {
    return {
      width: round(Number.isNaN(w) ? srcW : w),
      height: round(Number.isNaN(h) ? srcH : h),
    };
  }
  let scale = 1;
  if (!Number.isNaN(w) && !Number.isNaN(h)) {
    scale = Math.min(w / srcW, h / srcH);
  } else if (!Number.isNaN(w)) {
    scale = w / srcW;
  } else if (!Number.isNaN(h)) {
    scale = h / srcH;
  }
  return { width: round(srcW * scale), height: round(srcH * scale) };
}

/** Com proporção travada: dado um lado novo, devolve o outro. */
export function linkedDimension(
  srcW: number,
  srcH: number,
  changed: 'width' | 'height',
  value: number,
): number {
  if (!valid(value) || !valid(srcW) || !valid(srcH)) return Number.NaN;
  return Math.max(
    1,
    Math.round(
      changed === 'width' ? (value * srcH) / srcW : (value * srcW) / srcH,
    ),
  );
}

/** Mensagem de erro se o tamanho não puder ser gerado no navegador. */
export function validateDims(width: number, height: number): string | null {
  if (!valid(width) || !valid(height))
    return 'Informe largura e altura maiores que zero.';
  if (width > MAX_SIDE || height > MAX_SIDE)
    return `O maior lado aceito é ${MAX_SIDE.toLocaleString('pt-BR')} px.`;
  if (width * height > MAX_AREA)
    return 'Imagem grande demais para gerar no navegador (limite de 100 megapixels).';
  return null;
}

/** Normaliza uma cor hexadecimal (`abc`, `#AABBCC`) para `#aabbcc`, ou null. */
export function normalizeHex(input: string): string | null {
  const raw = input.trim().replace(/^#/, '').toLowerCase();
  if (/^[0-9a-f]{3}$/.test(raw)) {
    return `#${raw
      .split('')
      .map((c) => c + c)
      .join('')}`;
  }
  if (/^[0-9a-f]{6}$/.test(raw)) return `#${raw}`;
  return null;
}

/** Tamanho em caracteres do Base64 de `bytes` bytes (com preenchimento `=`). */
export const base64Length = (bytes: number): number =>
  bytes <= 0 ? 0 : 4 * Math.ceil(bytes / 3);
