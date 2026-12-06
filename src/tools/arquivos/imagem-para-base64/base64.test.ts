import { describe, expect, it } from 'vitest';
import {
  altFromName,
  base64Part,
  buildSnippets,
  overheadPercent,
  svgToDataUri,
} from './base64';

const uri = 'data:image/png;base64,iVBORw0KGgo=';

describe('base64Part', () => {
  it('extrai só o Base64', () => {
    expect(base64Part(uri)).toBe('iVBORw0KGgo=');
    expect(base64Part('data:image/svg+xml,%3Csvg')).toBe('');
    expect(base64Part('lixo')).toBe('');
  });
});

describe('buildSnippets', () => {
  it('monta CSS, HTML e Markdown', () => {
    const s = buildSnippets(uri, {
      alt: 'Logo "A" <b>',
      width: 10,
      height: 20,
    });
    expect(s.css).toBe(`background-image: url("${uri}");`);
    expect(s.html).toBe(
      `<img src="${uri}" alt="Logo &quot;A&quot; &lt;b>" width="10" height="20" />`,
    );
    expect(s.markdown).toBe(`![Logo "A" <b>](${uri})`);
  });
  it('omite dimensões desconhecidas', () => {
    expect(buildSnippets(uri, { alt: '' }).html).toBe(
      `<img src="${uri}" alt="" />`,
    );
  });
});

describe('svgToDataUri', () => {
  it('codifica o mínimo e troca aspas', () => {
    const out = svgToDataUri(
      '<?xml version="1.0"?>\n<!-- c --><svg xmlns="http://www.w3.org/2000/svg">\n  <path fill="#fff"/>\n</svg>',
    );
    expect(out).toBe(
      "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'%3E%3Cpath fill='%23fff'/%3E%3C/svg%3E",
    );
  });
});

describe('utilitários', () => {
  it('overhead e alt', () => {
    expect(overheadPercent(300, 400)).toBeCloseTo(33.33, 1);
    expect(overheadPercent(0, 10)).toBe(0);
    expect(altFromName('foto-da_praia.final.png')).toBe('foto da praia.final');
  });
});
