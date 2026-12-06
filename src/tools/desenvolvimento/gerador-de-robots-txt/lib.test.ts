import { describe, expect, it } from 'vitest';
import { buildRobots, checkRobots, newGroup, PRESETS } from './lib';

describe('buildRobots', () => {
  it('libera tudo por padrão', () => {
    expect(
      buildRobots({ groups: [newGroup()], sitemaps: '', comment: '' }),
    ).toBe('User-agent: *\nDisallow:\n');
  });

  it('monta grupos, crawl-delay, sitemap e comentário', () => {
    const txt = buildRobots({
      comment: 'robots do site',
      groups: [
        newGroup({ disallow: '/admin/\n/tmp/', allow: '/admin/publico/' }),
        newGroup({
          userAgents: 'Bingbot',
          crawlDelay: '2,5',
          disallow: '/busca',
        }),
      ],
      sitemaps: 'https://exemplo.com.br/sitemap.xml',
    });
    expect(txt).toBe(
      [
        '# robots do site',
        '',
        'User-agent: *',
        'Allow: /admin/publico/',
        'Disallow: /admin/',
        'Disallow: /tmp/',
        '',
        'User-agent: Bingbot',
        'Disallow: /busca',
        'Crawl-delay: 2.5',
        '',
        'Sitemap: https://exemplo.com.br/sitemap.xml',
        '',
      ].join('\n'),
    );
  });

  it('preset de IA gera dois grupos', () => {
    const groups = PRESETS.find((p) => p.id === 'ia')?.build() ?? [];
    const txt = buildRobots({ groups, sitemaps: '', comment: '' });
    expect(txt).toContain('User-agent: GPTBot');
    expect(txt.match(/User-agent: \*/g)).toHaveLength(1);
  });
});

describe('checkRobots', () => {
  it('aponta caminhos e sitemaps errados', () => {
    const issues = checkRobots({
      groups: [newGroup({ disallow: 'admin\nhttps://x.com/a' })],
      sitemaps: 'sitemap.xml',
      comment: '',
    });
    expect(issues.filter((i) => i.level === 'erro')).toHaveLength(4);
  });
  it('avisa sobre bloquear tudo e robô repetido', () => {
    const issues = checkRobots({
      groups: [newGroup({ disallow: '/' }), newGroup({ userAgents: '*' })],
      sitemaps: '',
      comment: '',
    });
    expect(issues.map((i) => i.level)).toEqual(['aviso', 'aviso']);
  });
});
