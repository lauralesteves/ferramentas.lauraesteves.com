import { Marked, type Tokens } from 'marked';

/** Escapa texto para HTML. */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Só deixa passar links http(s), mailto, tel, âncoras e caminhos relativos. */
export function safeUrl(url: string): string {
  const trimmed = url.trim();
  // Remove caracteres de controle e espaços que o navegador ignoraria no esquema.
  // biome-ignore lint/suspicious/noControlCharactersInRegex: é exatamente o que queremos remover
  const compact = trimmed.replace(/[\u0000- \u007f-\u009f]/g, '').toLowerCase();
  const scheme = compact.match(/^([a-z][a-z0-9+.-]*):/)?.[1];
  if (!scheme) return trimmed;
  return ['http', 'https', 'mailto', 'tel'].includes(scheme) ? trimmed : '#';
}

const marked = new Marked({
  gfm: true,
  breaks: false,
  renderer: {
    // HTML cru dentro do Markdown vira texto visível, nunca é executado.
    html({ text }: Tokens.HTML | Tokens.Tag) {
      return escapeHtml(text);
    },
  },
  walkTokens(token) {
    if (token.type === 'link' || token.type === 'image') {
      const t = token as Tokens.Link | Tokens.Image;
      t.href = safeUrl(t.href);
    }
  },
});

/**
 * Markdown (GFM) → HTML seguro: HTML embutido é escapado e links com
 * esquemas perigosos (javascript:, data:…) viram "#".
 */
export function renderMarkdown(source: string): string {
  return marked.parse(source, { async: false }) as string;
}

/** Título do documento: primeiro cabeçalho # do texto. */
export function extractTitle(source: string): string {
  const match = source.match(/^\s{0,3}#{1,6}\s+(.+?)\s*#*\s*$/m);
  return match ? match[1].replace(/[*_`[\]]/g, '').trim() : 'Documento';
}

const DOC_CSS = `
:root{color-scheme:light dark}
body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;line-height:1.6;max-width:46rem;margin:2rem auto;padding:0 1rem;color:#1f2330;background:#fff}
@media (prefers-color-scheme:dark){body{color:#e7ecf2;background:#0f0f1a}a{color:#00c8d0}pre,code{background:#1a1a2e!important}th,td{border-color:#2a2a44!important}blockquote{border-color:#a955ff!important}}
h1,h2,h3{line-height:1.25}
a{color:#6b2bd9}
img{max-width:100%}
pre{background:#f3f4f8;padding:1rem;border-radius:.5rem;overflow:auto}
code{background:#f3f4f8;padding:.1rem .3rem;border-radius:.25rem;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:.9em}
pre code{padding:0;background:none}
blockquote{margin:0;padding-left:1rem;border-left:4px solid #a955ff;opacity:.85}
table{border-collapse:collapse}
th,td{border:1px solid #d5d8e0;padding:.4rem .7rem}
hr{border:0;border-top:1px solid #d5d8e0}
`.trim();

/** Documento HTML completo, pronto para salvar. */
export function buildHtmlDocument(bodyHtml: string, title: string): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>
${DOC_CSS}
</style>
</head>
<body>
${bodyHtml}
</body>
</html>
`;
}
