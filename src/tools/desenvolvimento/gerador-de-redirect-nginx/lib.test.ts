import { describe, expect, it } from 'vitest';
import {
  buildNginx,
  defaultOptions,
  escapeRegex,
  parseLines,
  pathOf,
} from './lib';

const exact = { ...defaultOptions, trailingSlash: false };

describe('parseLines', () => {
  it('lê vários formatos de separador e códigos', () => {
    const { rules, issues } = parseLines(
      '/a /b\nhttps://site.com/c?x=1 -> /d 302\n/e,https://novo.com/e\n# comentário\n\n/f\t/g\t308',
      301,
    );
    expect(issues).toEqual([]);
    expect(rules.map((r) => [r.from, r.to, r.status])).toEqual([
      ['/a', '/b', 301],
      ['/c?x=1', '/d', 302],
      ['/e', 'https://novo.com/e', 301],
      ['/f', '/g', 308],
    ]);
  });
  it('acusa erros, loops, repetidos e cadeias', () => {
    const { rules, issues } = parseLines(
      '/a\n/b /b\nx /c\n/d /e\n/d /f\n/e /g',
      301,
    );
    expect(rules).toHaveLength(2);
    expect(issues.map((i) => i.level)).toEqual([
      'erro',
      'erro',
      'erro',
      'aviso',
      'aviso',
    ]);
  });
  it('extrai caminho de URLs', () => {
    expect(pathOf('https://x.com/a/b?c=1#z')).toBe('/a/b?c=1');
    expect(pathOf('a/b')).toBeNull();
  });
});

describe('buildNginx', () => {
  it('location exato', () => {
    expect(buildNginx('/antigo /novo', exact).config).toBe(
      'location = /antigo {\n    return 301 /novo;\n}',
    );
  });
  it('location com barra opcional e sem diferenciar maiúsculas', () => {
    expect(
      buildNginx('/blog/post.html/ /artigo', {
        ...defaultOptions,
        caseInsensitive: true,
      }).config,
    ).toBe('location ~* ^/blog/post\\.html/?$ {\n    return 301 /artigo;\n}');
  });
  it('rewrite permanente e temporário, com e sem query', () => {
    const r = buildNginx('/a /b\n/c /d 302', {
      ...exact,
      mode: 'rewrite',
      keepQuery: false,
    });
    expect(r.config).toBe(
      'rewrite ^/a$ /b? permanent;\nrewrite ^/c$ /d? redirect;',
    );
  });
  it('map com $request_uri quando há query', () => {
    const r = buildNginx('/a?id=1 /b\n/c /d', { ...exact, mode: 'map' });
    expect(r.config).toContain('map $request_uri $redirect_destino {');
    expect(r.config).toContain('    /a?id=1 /b;');
    expect(r.config).toContain('return 301 $redirect_destino;');
  });
  it('map separa por código', () => {
    const r = buildNginx('/a /b\n/c /d 302', { ...exact, mode: 'map' });
    expect(r.config).toContain('map $uri $redirect_301');
    expect(r.config).toContain('map $uri $redirect_302');
  });
  it('avisa sobre query no modo location', () => {
    expect(buildNginx('/a?x=1 /b', exact).issues[0].line).toBe(0);
  });
  it('escapa regex e aspas', () => {
    expect(escapeRegex('/a.b(1)')).toBe('/a\\.b\\(1\\)');
    expect(buildNginx('/a /b{x}', exact).config).toContain(
      'return 301 "/b{x}";',
    );
  });
});
