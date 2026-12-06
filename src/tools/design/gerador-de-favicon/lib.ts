/** Partes puras do gerador de favicon: ICO, manifest e snippet HTML. */

export interface IcoImage {
  /** Lado em pixels (1 a 256). */
  size: number;
  /** Bytes de um PNG quadrado desse tamanho. */
  png: Uint8Array;
}

/**
 * Monta um .ico com PNGs embutidos (aceito por todos os navegadores atuais e
 * pelo Windows Vista em diante).
 */
export function encodeIco(images: IcoImage[]): Uint8Array {
  const headerSize = 6;
  const entrySize = 16;
  const dataStart = headerSize + entrySize * images.length;
  const total =
    dataStart + images.reduce((sum, img) => sum + img.png.length, 0);
  const out = new Uint8Array(total);
  const view = new DataView(out.buffer);

  view.setUint16(0, 0, true); // reservado
  view.setUint16(2, 1, true); // tipo 1 = ícone
  view.setUint16(4, images.length, true);

  let offset = dataStart;
  images.forEach((img, i) => {
    if (img.size < 1 || img.size > 256) {
      throw new RangeError(`Tamanho inválido para ICO: ${img.size}`);
    }
    const entry = headerSize + i * entrySize;
    const side = img.size === 256 ? 0 : img.size;
    view.setUint8(entry, side); // largura
    view.setUint8(entry + 1, side); // altura
    view.setUint8(entry + 2, 0); // paleta
    view.setUint8(entry + 3, 0); // reservado
    view.setUint16(entry + 4, 1, true); // planos
    view.setUint16(entry + 6, 32, true); // bits por pixel
    view.setUint32(entry + 8, img.png.length, true);
    view.setUint32(entry + 12, offset, true);
    out.set(img.png, offset);
    offset += img.png.length;
  });

  return out;
}

export interface OutputFile {
  name: string;
  size: number;
  purpose: string;
}

export const PNG_FILES: OutputFile[] = [
  { name: 'favicon-16x16.png', size: 16, purpose: 'Aba do navegador' },
  {
    name: 'favicon-32x32.png',
    size: 32,
    purpose: 'Aba em telas de alta densidade',
  },
  { name: 'favicon-48x48.png', size: 48, purpose: 'Atalhos e Windows' },
  {
    name: 'apple-touch-icon.png',
    size: 180,
    purpose: 'Tela de início do iPhone e iPad',
  },
  { name: 'android-chrome-192x192.png', size: 192, purpose: 'Android e PWA' },
  {
    name: 'android-chrome-512x512.png',
    size: 512,
    purpose: 'Tela de abertura do PWA',
  },
];

export const ICO_SIZES = [16, 32, 48];

export interface ManifestInput {
  name: string;
  shortName: string;
  themeColor: string;
  backgroundColor: string;
}

export function webManifest(input: ManifestInput): string {
  const name = input.name.trim() || 'Meu site';
  return `${JSON.stringify(
    {
      name,
      short_name: input.shortName.trim() || name.slice(0, 12),
      icons: [
        {
          src: '/android-chrome-192x192.png',
          sizes: '192x192',
          type: 'image/png',
        },
        {
          src: '/android-chrome-512x512.png',
          sizes: '512x512',
          type: 'image/png',
        },
      ],
      theme_color: input.themeColor,
      background_color: input.backgroundColor,
      display: 'standalone',
    },
    null,
    2,
  )}\n`;
}

export function htmlSnippet(themeColor: string): string {
  return [
    '<link rel="icon" href="/favicon.ico" sizes="48x48">',
    '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">',
    '<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">',
    '<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">',
    '<link rel="manifest" href="/site.webmanifest">',
    `<meta name="theme-color" content="${themeColor}">`,
  ].join('\n');
}

/** Raio do canto (em px) para cada forma. */
export function cornerRadius(shape: Shape, size: number): number {
  if (shape === 'circulo') return size / 2;
  if (shape === 'arredondado') return size * 0.22;
  return 0;
}

export type Shape = 'quadrado' | 'arredondado' | 'circulo';

/** Pega até `max` "letras" visíveis (emojis compostos contam como uma). */
export function graphemes(text: string, max: number): string {
  const Segmenter = (
    Intl as unknown as {
      Segmenter?: new (
        locale: string,
        options: { granularity: 'grapheme' },
      ) => { segment: (s: string) => Iterable<{ segment: string }> };
    }
  ).Segmenter;
  const parts = Segmenter
    ? Array.from(
        new Segmenter('pt-BR', { granularity: 'grapheme' }).segment(text),
        (s) => s.segment,
      )
    : Array.from(text);
  return parts.slice(0, max).join('');
}
