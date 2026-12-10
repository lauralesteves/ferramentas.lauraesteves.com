import { describe, expect, it } from 'vitest';
import { runChecks } from './checks';
import { emptyPage, GOOD_URL, goodPage } from './fixtures';
import { band, computeScore } from './score';

describe('band', () => {
  it('faixas da nota', () => {
    expect(band(100)).toBe('Ótimo');
    expect(band(90)).toBe('Ótimo');
    expect(band(89)).toBe('Bom, com alguns ajustes');
    expect(band(70)).toBe('Bom, com alguns ajustes');
    expect(band(69)).toBe('Precisa de atenção');
    expect(band(50)).toBe('Precisa de atenção');
    expect(band(49)).toBe('Problemas sérios');
  });
});

describe('computeScore', () => {
  it('página ok tira 100', () => {
    const score = computeScore(
      runChecks({
        facts: goodPage(),
        url: GOOD_URL,
        keyword: 'bolo de cenoura',
      }),
    );
    expect(score.overall).toBe(100);
    expect(score.band).toBe('Ótimo');
    expect(score.counts).toMatchObject({ critical: 0, warning: 0, tip: 0 });
    expect(score.categories.every((c) => c.score === 100)).toBe(true);
  });

  it('página vazia tem problemas sérios', () => {
    const score = computeScore(runChecks({ facts: emptyPage() }));
    expect(score.overall).toBeLessThan(50);
    expect(score.band).toBe('Problemas sérios');
    expect(score.counts.critical).toBeGreaterThan(0);
  });

  it('noindex derruba a indexabilidade', () => {
    const score = computeScore(
      runChecks({
        facts: goodPage({
          metas: [...goodPage().metas, { key: 'robots', content: 'noindex' }],
        }),
        url: GOOD_URL,
      }),
    );
    const indexing = score.categories.find((c) => c.key === 'indexing');
    // 15 de 22 pontos aplicáveis (noindex 15, canonical 5, lang 2)
    expect(indexing?.score).toBe(Math.round(100 * (1 - 15 / 22)));
    expect(score.counts.critical).toBe(1);
  });

  it('testes que não se aplicam saem da conta', () => {
    // Sem palavra-chave, os testes de palavra-chave não pesam no Conteúdo.
    const score = computeScore(runChecks({ facts: goodPage() }));
    const content = score.categories.find((c) => c.key === 'content');
    expect(content?.score).toBe(100);
  });

  it('peso perdido normalizado pelos pesos aplicáveis', () => {
    const score = computeScore([
      {
        id: 'a',
        category: 'images',
        title: 'a',
        severity: 'warning',
        weight: 6,
        status: 'fail',
        lost: 6,
        found: 'x',
        fix: 'y',
      },
      {
        id: 'b',
        category: 'images',
        title: 'b',
        severity: 'tip',
        weight: 2,
        status: 'pass',
        lost: 0,
        found: 'x',
      },
      {
        id: 'c',
        category: 'images',
        title: 'c',
        severity: 'tip',
        weight: 50,
        status: 'na',
        lost: 0,
        found: 'x',
      },
    ]);
    const images = score.categories.find((c) => c.key === 'images');
    expect(images?.score).toBe(25);
    // Só Imagens tem testes, então a geral é a nota dela.
    expect(score.overall).toBe(25);
    expect(score.categories.find((c) => c.key === 'meta')?.score).toBeNull();
  });
});
