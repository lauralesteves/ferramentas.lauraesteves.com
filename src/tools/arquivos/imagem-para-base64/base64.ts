/** Montagem dos trechos de código a partir de um data URI (puro). */

export interface Snippets {
  dataUri: string;
  base64: string;
  css: string;
  html: string;
  markdown: string;
}

/** Parte Base64 de um data URI (vazio se não for Base64). */
export function base64Part(dataUri: string): string {
  const comma = dataUri.indexOf(',');
  if (comma < 0) return '';
  return /;base64$/i.test(dataUri.slice(0, comma))
    ? dataUri.slice(comma + 1)
    : '';
}

const escapeAttr = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function buildSnippets(
  dataUri: string,
  opts: { alt: string; width?: number; height?: number },
): Snippets {
  const size =
    opts.width && opts.height
      ? ` width="${opts.width}" height="${opts.height}"`
      : '';
  return {
    dataUri,
    base64: base64Part(dataUri),
    css: `background-image: url("${dataUri}");`,
    html: `<img src="${dataUri}" alt="${escapeAttr(opts.alt)}"${size} />`,
    markdown: `![${opts.alt.replace(/[[\]]/g, '')}](${dataUri})`,
  };
}

/**
 * Data URI de SVG codificado em URL (sem Base64): costuma ser ~30% menor.
 * Mantém só o mínimo escapado para funcionar dentro de url("…").
 */
export function svgToDataUri(svg: string): string {
  const compact = svg
    .replace(/<\?xml[^>]*\?>/i, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\s+/g, ' ')
    .replace(/>\s+</g, '><')
    .trim()
    .replace(/"/g, "'");
  const encoded = compact.replace(/[%#<>{}\r\n]/g, (c) =>
    encodeURIComponent(c),
  );
  return `data:image/svg+xml,${encoded}`;
}

/** Quanto o texto cresceu em relação ao arquivo, em %. */
export function overheadPercent(fileBytes: number, textLength: number): number {
  if (!(fileBytes > 0)) return 0;
  return ((textLength - fileBytes) / fileBytes) * 100;
}

/** Texto alternativo a partir do nome do arquivo: `foto-praia.png` → `foto praia`. */
export function altFromName(name: string): string {
  const dot = name.lastIndexOf('.');
  return (dot > 0 ? name.slice(0, dot) : name).replace(/[-_]+/g, ' ').trim();
}
