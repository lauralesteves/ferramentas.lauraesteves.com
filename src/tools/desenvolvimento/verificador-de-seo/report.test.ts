import { describe, expect, it } from 'vitest';
import { runChecks } from './checks';
import { emptyPage, GOOD_URL, goodPage } from './fixtures';
import { buildReport, toolLink } from './report';
import { computeScore, DISCLAIMER } from './score';

const date = new Date(2026, 0, 15);

describe('buildReport', () => {
  it('página vazia: nota, problemas por gravidade e links das ferramentas', () => {
    const results = runChecks({ facts: emptyPage() });
    const report = buildReport({ results, score: computeScore(results), date });
    expect(report).toMatch(/^# Relatório de SEO on-page/);
    expect(report).toContain('Problemas sérios');
    expect(report).toContain('### [Crítico] Título da página');
    expect(report.indexOf('[Crítico]')).toBeLessThan(report.indexOf('[Aviso]'));
    expect(report.indexOf('[Aviso]')).toBeLessThan(report.indexOf('[Dica]'));
    expect(report).toContain(
      '[Meta descrições em lote](https://ferramentas.lauraesteves.com/meta-descricoes-em-lote)',
    );
    expect(report).toContain('**Como corrigir:**');
    expect(report).toContain(DISCLAIMER);
    expect(report).toContain('15 de janeiro de 2026');
  });

  it('página ok: sem problemas, com URL e palavra-chave', () => {
    const results = runChecks({
      facts: goodPage(),
      url: GOOD_URL,
      keyword: 'bolo de cenoura',
    });
    const report = buildReport({
      results,
      score: computeScore(results),
      url: GOOD_URL,
      keyword: 'bolo de cenoura',
      date,
    });
    expect(report).toContain(`- **URL:** ${GOOD_URL}`);
    expect(report).toContain('- **Palavra-chave:** bolo de cenoura');
    expect(report).toContain('## Nota geral: 100/100 (Ótimo)');
    expect(report).toContain('Nenhum problema encontrado.');
    expect(report).toContain('| Conteúdo | 100/100 |');
  });

  it('escapa tags para não virarem HTML', () => {
    const results = runChecks({ facts: emptyPage() });
    const report = buildReport({ results, score: computeScore(results), date });
    expect(report).toContain('\\<title\\>');
    expect(report).not.toMatch(/[^\\]<title>/);
  });

  it('JSON-LD inválido aparece com o erro', () => {
    const results = runChecks({ facts: goodPage({ jsonLd: ['{oops'] }) });
    const report = buildReport({ results, score: computeScore(results), date });
    expect(report).toContain('JSON-LD válido');
    expect(report).toContain('  - Bloco 1:');
  });
});

describe('toolLink', () => {
  it('só para ferramentas do catálogo', () => {
    expect(toolLink('gerador-de-slug')).toContain('Gerador de slug');
    expect(toolLink('nao-existe')).toBeNull();
    expect(toolLink()).toBeNull();
  });
});
