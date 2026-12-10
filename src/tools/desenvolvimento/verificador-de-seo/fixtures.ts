/** PageFacts montados à mão para os testes (sem DOM). */

import type { PageFacts } from './extract';

const lorem = (n: number, lead = '') =>
  `${lead} ${Array.from({ length: n }, (_, i) => `palavra${i}`).join(' ')}`.trim();

/** Página vazia: o que sai de `extractFacts('')`. */
export function emptyPage(): PageFacts {
  return {
    htmlBytes: 0,
    lang: '',
    charset: false,
    titles: [],
    metas: [],
    canonicals: [],
    hreflangs: [],
    favicon: false,
    headings: [],
    mainText: '',
    bodyText: '',
    links: [],
    images: [],
    headScripts: [],
    scriptCount: 0,
    jsonLd: [],
    resources: [],
  };
}

/** Página que passa em tudo, com URL https://exemplo.com.br/bolo-de-cenoura. */
export function goodPage(overrides: Partial<PageFacts> = {}): PageFacts {
  const text = lorem(400, 'Receita de bolo de cenoura fofinho com cobertura.');
  return {
    htmlBytes: 20_000,
    lang: 'pt-BR',
    charset: true,
    titles: ['Bolo de cenoura fofinho: receita fácil e rápida'],
    metas: [
      {
        key: 'description',
        content:
          'Aprenda a fazer bolo de cenoura fofinho com cobertura de chocolate, em 40 minutos, com ingredientes simples que você já tem em casa hoje.',
      },
      { key: 'viewport', content: 'width=device-width, initial-scale=1' },
      { key: 'og:title', content: 'Bolo de cenoura' },
      { key: 'og:description', content: 'Receita fácil' },
      { key: 'og:image', content: 'https://exemplo.com.br/bolo.jpg' },
      { key: 'twitter:card', content: 'summary_large_image' },
    ],
    canonicals: ['https://exemplo.com.br/bolo-de-cenoura'],
    hreflangs: [],
    favicon: true,
    headings: [
      { level: 1, text: 'Bolo de cenoura fofinho' },
      { level: 2, text: 'Ingredientes' },
      { level: 3, text: 'Cobertura' },
      { level: 2, text: 'Modo de preparo' },
    ],
    mainText: text,
    bodyText: text,
    links: [
      { href: '/receitas', text: 'Mais receitas de bolo', rel: '' },
      {
        href: 'https://outro.com/forno',
        text: 'guia de temperatura do forno',
        rel: 'nofollow',
      },
    ],
    images: [
      {
        src: '/bolo.jpg',
        alt: 'Bolo de cenoura com cobertura',
        width: true,
        height: true,
      },
    ],
    headScripts: [
      {
        src: '/app.js',
        async: false,
        defer: true,
        module: false,
        executable: true,
      },
    ],
    scriptCount: 1,
    jsonLd: [
      '{"@context":"https://schema.org","@type":"Recipe","name":"Bolo"}',
    ],
    resources: ['/bolo.jpg', '/app.js', 'https://cdn.exemplo.com.br/a.css'],
    ...overrides,
  };
}

export const GOOD_URL = 'https://exemplo.com.br/bolo-de-cenoura';
