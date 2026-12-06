import { describe, expect, it } from 'vitest';
import {
  buildHtmlDocument,
  extractTitle,
  renderMarkdown,
  safeUrl,
} from './lib';

describe('renderMarkdown', () => {
  it('renderiza GFM básico', () => {
    const html = renderMarkdown(
      '# Olá\n\n**negrito** e `código`\n\n- [x] feito\n\n| a | b |\n|-|-|\n| 1 | 2 |',
    );
    expect(html).toContain('<h1>Olá</h1>');
    expect(html).toContain('<strong>negrito</strong>');
    expect(html).toContain('<code>código</code>');
    expect(html).toContain('<table>');
    expect(html).toContain('type="checkbox"');
  });

  it('escapa HTML embutido', () => {
    const html = renderMarkdown(
      '<script>alert(1)</script>\n\noi <img src=x onerror=alert(1)>',
    );
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;script&gt;');
  });

  it('neutraliza links perigosos', () => {
    expect(renderMarkdown('[x](javascript:alert(1))')).toContain('href="#"');
    expect(renderMarkdown('[x](JaVa\tScript:alert(1))')).not.toMatch(
      /javascript/i,
    );
    expect(renderMarkdown('![x](data:image/svg+xml;base64,AAA)')).toContain(
      'src="#"',
    );
    expect(renderMarkdown('[x](https://exemplo.com)')).toContain(
      'href="https://exemplo.com"',
    );
  });
});

describe('safeUrl', () => {
  it('mantém relativos e esquemas seguros', () => {
    expect(safeUrl('/pagina')).toBe('/pagina');
    expect(safeUrl('#secao')).toBe('#secao');
    expect(safeUrl('mailto:a@b.com')).toBe('mailto:a@b.com');
    expect(safeUrl('vbscript:x')).toBe('#');
  });
});

describe('documento', () => {
  it('extrai título e monta o HTML', () => {
    expect(extractTitle('texto\n## Meu *título*\n')).toBe('Meu título');
    expect(extractTitle('sem título')).toBe('Documento');
    const doc = buildHtmlDocument('<p>oi</p>', 'A <b>');
    expect(doc).toContain('<title>A &lt;b&gt;</title>');
    expect(doc).toContain('lang="pt-BR"');
  });
});
