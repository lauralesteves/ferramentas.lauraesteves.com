import { describe, expect, it } from 'vitest';
import {
  checkEntries,
  type HreflangEntry,
  normalizeLang,
  toHtml,
  toHttpHeader,
  toSitemap,
  validateLang,
} from './lib';

const e = (lang: string, url: string, id = lang): HreflangEntry => ({
  id,
  lang,
  url,
});

const entries = [
  e('pt-BR', 'https://exemplo.com.br/'),
  e('en', 'https://exemplo.com.br/en/'),
  e('x-default', 'https://exemplo.com.br/en/'),
];

describe('códigos de idioma', () => {
  it('normaliza', () => {
    expect(normalizeLang('pt_br')).toBe('pt-BR');
    expect(normalizeLang('ZH-HANT')).toBe('zh-Hant');
    expect(normalizeLang('X-Default')).toBe('x-default');
  });
  it('valida', () => {
    expect(validateLang('pt-BR')).toBeNull();
    expect(validateLang('es-419')).toBeNull();
    expect(validateLang('en-UK')).toMatch(/GB/);
    expect(validateLang('BR')).toMatch(/país/);
    expect(validateLang('portugues')).not.toBeNull();
  });
});

describe('saídas', () => {
  it('HTML', () => {
    expect(toHtml(entries)).toBe(
      [
        '<link rel="alternate" hreflang="pt-BR" href="https://exemplo.com.br/" />',
        '<link rel="alternate" hreflang="en" href="https://exemplo.com.br/en/" />',
        '<link rel="alternate" hreflang="x-default" href="https://exemplo.com.br/en/" />',
      ].join('\n'),
    );
  });
  it('cabeçalho HTTP', () => {
    expect(toHttpHeader(entries.slice(0, 2))).toBe(
      'Link: <https://exemplo.com.br/>; rel="alternate"; hreflang="pt-BR", <https://exemplo.com.br/en/>; rel="alternate"; hreflang="en"',
    );
  });
  it('sitemap com um <url> por página', () => {
    const xml = toSitemap(entries);
    expect(xml.match(/<url>/g)).toHaveLength(2);
    expect(xml.match(/xhtml:link/g)).toHaveLength(6);
  });
  it('ignora linhas inválidas', () => {
    expect(toHtml([e('xx-UK', 'nada')])).toBe('');
  });
});

describe('checkEntries', () => {
  it('acha erros por linha e repetidos', () => {
    const r = checkEntries([
      e('pt-BR', 'https://a.com/', '1'),
      e('pt-br', '/b', '2'),
    ]);
    expect(r.rowErrors['2']).toHaveLength(2);
    expect(r.warnings.some((w) => w.includes('x-default'))).toBe(true);
  });
});
