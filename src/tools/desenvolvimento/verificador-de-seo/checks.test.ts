import { describe, expect, it } from 'vitest';
import {
  jsonLdTypes,
  looksLikeSpa,
  parsePageUrl,
  type Result,
  runChecks,
  sortProblems,
} from './checks';
import { emptyPage, GOOD_URL, goodPage } from './fixtures';

const byId = (results: Result[], id: string) => {
  const r = results.find((x) => x.id === id);
  if (!r) throw new Error(`teste ${id} não encontrado`);
  return r;
};

describe('runChecks', () => {
  it('página ok passa em todos os testes que se aplicam', () => {
    const results = runChecks({
      facts: goodPage(),
      url: GOOD_URL,
      keyword: 'Bolo de Cenoura',
    });
    const failed = results.filter((r) => r.status === 'fail');
    expect(failed.map((r) => r.id)).toEqual([]);
    expect(byId(results, 'hreflang').status).toBe('na');
    expect(byId(results, 'json-ld-valid').found).toContain('Recipe');
  });

  it('todo teste que falha tem "o que encontramos" e "como corrigir"', () => {
    const results = runChecks({
      facts: emptyPage(),
      url: 'http://exemplo.com/Pagina_Nova?id=1',
      keyword: 'bolo',
    });
    for (const r of results.filter((x) => x.status === 'fail')) {
      expect(r.found, r.id).not.toBe('');
      expect(r.fix, r.id).toBeTruthy();
    }
  });

  it('página vazia falha nos testes principais', () => {
    const results = runChecks({ facts: emptyPage() });
    for (const id of [
      'title',
      'description',
      'viewport',
      'h1',
      'word-count',
      'canonical',
      'lang',
    ]) {
      expect(byId(results, id).status, id).toBe('fail');
    }
    expect(byId(results, 'images-alt').status).toBe('pass');
    expect(byId(results, 'images-alt').found).toBe(
      'Nenhuma imagem para verificar.',
    );
    for (const id of ['https', 'clean-url', 'keyword-title', 'title-length']) {
      expect(byId(results, id).status, id).toBe('na');
    }
  });

  it('noindex é crítico', () => {
    const facts = goodPage({
      metas: [{ key: 'robots', content: 'noindex, follow' }],
    });
    const r = byId(runChecks({ facts }), 'noindex');
    expect(r.status).toBe('fail');
    expect(r.severity).toBe('critical');
    expect(r.lost).toBe(15);
    const g = byId(
      runChecks({
        facts: goodPage({ metas: [{ key: 'googlebot', content: 'none' }] }),
      }),
      'noindex',
    );
    expect(g.status).toBe('fail');
  });

  it('sem H1 é aviso, vários H1 é dica', () => {
    const none = byId(
      runChecks({ facts: goodPage({ headings: [{ level: 2, text: 'a' }] }) }),
      'h1',
    );
    expect(none.status).toBe('fail');
    expect(none.severity).toBe('warning');

    const many = byId(
      runChecks({
        facts: goodPage({
          headings: [
            { level: 1, text: 'a' },
            { level: 1, text: 'b' },
          ],
        }),
      }),
      'h1',
    );
    expect(many.status).toBe('fail');
    expect(many.severity).toBe('tip');
    expect(many.lost).toBeLessThan(many.weight);
    expect(many.items).toHaveLength(2);
  });

  it('hierarquia que pula níveis', () => {
    const r = byId(
      runChecks({
        facts: goodPage({
          headings: [
            { level: 1, text: 'a' },
            { level: 2, text: 'b' },
            { level: 4, text: 'c' },
          ],
        }),
      }),
      'headings-order',
    );
    expect(r.status).toBe('fail');
    expect(r.items?.[0]).toContain('H2 → H4');
  });

  it('JSON-LD inválido é aviso e lista o erro', () => {
    const results = runChecks({
      facts: goodPage({
        jsonLd: ['{"@type":"Organization"}', '{"@type": "Product",}'],
      }),
    });
    const r = byId(results, 'json-ld-valid');
    expect(r.status).toBe('fail');
    expect(r.severity).toBe('warning');
    expect(r.items?.[0]).toMatch(/^Bloco 2/);
    expect(r.found).toContain('Organization');
    expect(byId(results, 'json-ld').status).toBe('pass');
  });

  it('palavra-chave ausente falha em título, H1, descrição, começo e URL', () => {
    const results = runChecks({
      facts: goodPage(),
      url: GOOD_URL,
      keyword: 'torta de limão',
    });
    for (const id of [
      'keyword-title',
      'keyword-h1',
      'keyword-description',
      'keyword-intro',
      'keyword-url',
    ]) {
      expect(byId(results, id).status, id).toBe('fail');
    }
    expect(byId(results, 'keyword-density').status).toBe('pass');
  });

  it('palavra-chave ignora acentos e caixa, mas exige termo inteiro', () => {
    const facts = goodPage({ titles: ['Pão de Queijo Mineiro em 30 minutos'] });
    expect(
      byId(runChecks({ facts, keyword: 'PAO DE QUEIJO' }), 'keyword-title')
        .status,
    ).toBe('pass');
    expect(
      byId(runChecks({ facts, keyword: 'queij' }), 'keyword-title').status,
    ).toBe('fail');
  });

  it('densidade acima de 3% vira dica informativa', () => {
    const text = Array.from({ length: 40 }, () => 'bolo bom demais').join(' ');
    const r = byId(
      runChecks({
        facts: goodPage({ mainText: text, bodyText: text }),
        keyword: 'bolo',
      }),
      'keyword-density',
    );
    expect(r.status).toBe('fail');
    expect(r.weight).toBe(0);
    expect(r.found).toContain('40 vezes');
  });

  it('título e descrição fora do tamanho', () => {
    const results = runChecks({
      facts: goodPage({
        titles: ['Curto'],
        metas: [{ key: 'description', content: 'Curta.' }],
      }),
    });
    expect(byId(results, 'title-length').status).toBe('fail');
    expect(byId(results, 'description-length').status).toBe('fail');
    expect(byId(results, 'description-length').tool).toBe(
      'meta-descricoes-em-lote',
    );
  });

  it('canonical ausente, duplicado, relativo ou apontando para outra URL', () => {
    const run = (canonicals: string[]) =>
      byId(
        runChecks({ facts: goodPage({ canonicals }), url: GOOD_URL }),
        'canonical',
      );
    expect(run([]).status).toBe('fail');
    expect(run(['/a', '/b']).found).toContain('2 links canonical');
    expect(run(['/bolo-de-cenoura']).found).toContain(
      'não é um endereço absoluto',
    );
    expect(run(['https://exemplo.com.br/outra']).found).toContain('outra URL');
    expect(run([`${GOOD_URL}/`]).status).toBe('pass');
  });

  it('hreflang sem x-default ou com código inválido', () => {
    const r = byId(
      runChecks({
        facts: goodPage({
          hreflangs: [
            { lang: 'pt-BR', href: 'https://a.com/' },
            { lang: 'en-UK', href: 'https://a.com/en' },
          ],
        }),
      }),
      'hreflang',
    );
    expect(r.status).toBe('fail');
    expect(r.tool).toBe('gerador-de-hreflang');
    expect(r.items).toContain('Falta a versão x-default.');
    expect(r.items?.some((i) => i.includes('GB'))).toBe(true);
  });

  it('links: sem texto, vagos, href ruim e internos x externos', () => {
    const results = runChecks({
      facts: goodPage({
        links: [
          { href: 'https://outro.com', text: '', rel: '' },
          { href: '/x', text: 'Clique aqui!', rel: '' },
          { href: 'javascript:void(0)', text: 'Abrir', rel: '' },
          { href: '#', text: 'Topo', rel: '' },
          { href: 'https://www.exemplo.com.br/y', text: 'Y', rel: '' },
        ],
      }),
      url: GOOD_URL,
    });
    expect(byId(results, 'links-name').status).toBe('fail');
    expect(byId(results, 'links-vague').items).toHaveLength(1);
    expect(byId(results, 'links-href').items).toHaveLength(2);
    expect(byId(results, 'links-internal').found).toBe(
      '2 links internos e 1 externo.',
    );
  });

  it('sem links internos é dica', () => {
    const r = byId(
      runChecks({
        facts: goodPage({
          links: [{ href: 'https://outro.com', text: 'Outro', rel: '' }],
        }),
        url: GOOD_URL,
      }),
      'links-internal',
    );
    expect(r.status).toBe('fail');
    expect(r.severity).toBe('tip');
  });

  it('imagens: sem alt é aviso, alt vazio é decorativa', () => {
    const results = runChecks({
      facts: goodPage({
        images: [
          { src: 'a.jpg', alt: null, width: false, height: false },
          { src: 'b.jpg', alt: '', width: true, height: true },
        ],
      }),
    });
    const alt = byId(results, 'images-alt');
    expect(alt.status).toBe('fail');
    expect(alt.found).toContain('1 imagem sem');
    expect(alt.items).toEqual(['sem alt: a.jpg', 'decorativa (alt=""): b.jpg']);
    expect(byId(results, 'images-size').items).toEqual(['a.jpg']);
  });

  it('HTTPS, conteúdo misto e URL limpa', () => {
    const http = runChecks({
      facts: goodPage(),
      url: 'http://exemplo.com.br/Bolo_De_Cenoura?utm=x',
    });
    expect(byId(http, 'https').status).toBe('fail');
    expect(byId(http, 'https').severity).toBe('critical');
    expect(byId(http, 'clean-url').items).toHaveLength(3);

    const mixed = runChecks({
      facts: goodPage({ resources: ['http://cdn.com/a.js', '/b.css'] }),
      url: GOOD_URL,
    });
    expect(byId(mixed, 'mixed-content').status).toBe('fail');
    expect(byId(mixed, 'mixed-content').items).toEqual(['http://cdn.com/a.js']);
  });

  it('script bloqueante e HTML grande', () => {
    const results = runChecks({
      facts: goodPage({
        htmlBytes: 600 * 1024,
        headScripts: [
          {
            src: '/a.js',
            async: false,
            defer: false,
            module: false,
            executable: true,
          },
          {
            src: '/b.js',
            async: false,
            defer: false,
            module: true,
            executable: true,
          },
          {
            src: '',
            async: false,
            defer: false,
            module: false,
            executable: true,
          },
        ],
      }),
    });
    expect(byId(results, 'blocking-scripts').items).toEqual(['/a.js']);
    expect(byId(results, 'html-size').status).toBe('fail');
  });

  it('meta keywords é só informativa', () => {
    const r = byId(
      runChecks({
        facts: goodPage({ metas: [{ key: 'keywords', content: 'a, b' }] }),
      }),
      'meta-keywords',
    );
    expect(r.status).toBe('fail');
    expect(r.weight).toBe(0);
  });
});

describe('auxiliares', () => {
  it('parsePageUrl aceita endereço sem esquema', () => {
    expect(parsePageUrl('exemplo.com/a')?.href).toBe('https://exemplo.com/a');
    expect(parsePageUrl('ftp://x.com')).toBeNull();
    expect(parsePageUrl('')).toBeNull();
    expect(parsePageUrl('/relativo')).toBeNull();
  });

  it('jsonLdTypes lê @graph e listas', () => {
    expect(
      jsonLdTypes({
        '@graph': [
          { '@type': 'WebPage' },
          { '@type': ['Organization', 'Brand'] },
        ],
      }),
    ).toEqual(['WebPage', 'Organization', 'Brand']);
  });

  it('looksLikeSpa: pouco texto e vários scripts', () => {
    expect(looksLikeSpa({ ...emptyPage(), scriptCount: 3 })).toBe(true);
    expect(looksLikeSpa(goodPage({ scriptCount: 5 }))).toBe(false);
  });

  it('sortProblems ordena por gravidade', () => {
    const problems = sortProblems(runChecks({ facts: emptyPage() }));
    const order = problems.map((p) => p.severity);
    expect(order[0]).toBe('critical');
    expect(order.indexOf('tip')).toBeGreaterThan(order.lastIndexOf('warning'));
  });
});
