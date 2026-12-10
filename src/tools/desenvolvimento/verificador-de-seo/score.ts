/** Result[] -> notas por categoria e geral. Puro. */

import { CATEGORIES, type CategoryKey, type Result } from './checks';

export interface CategoryScore {
  key: CategoryKey;
  label: string;
  /** 0 a 100, ou `null` quando nenhum teste com peso se aplica. */
  score: number | null;
  failed: number;
  passed: number;
}

export interface Counts {
  critical: number;
  warning: number;
  tip: number;
  passed: number;
}

export interface Score {
  overall: number;
  band: string;
  categories: CategoryScore[];
  counts: Counts;
}

export const DISCLAIMER =
  'A nota é uma ponderação nossa de boas práticas de SEO on-page, não uma posição no Google.';

export function band(score: number): string {
  if (score >= 90) return 'Ótimo';
  if (score >= 70) return 'Bom, com alguns ajustes';
  if (score >= 50) return 'Precisa de atenção';
  return 'Problemas sérios';
}

/**
 * Cada categoria começa em 100 e perde os pontos dos testes que falharam,
 * normalizados pelo total de pesos dos testes que se aplicam. A nota geral é
 * a média das categorias ponderada pelo peso de cada uma (CATEGORIES).
 */
export function computeScore(results: Result[]): Score {
  const categories = CATEGORIES.map(({ key, label }): CategoryScore => {
    const own = results.filter((r) => r.category === key && r.status !== 'na');
    const total = own.reduce((sum, r) => sum + r.weight, 0);
    const lost = own.reduce((sum, r) => sum + r.lost, 0);
    return {
      key,
      label,
      score: total > 0 ? Math.round(100 * (1 - lost / total)) : null,
      failed: own.filter((r) => r.status === 'fail').length,
      passed: own.filter((r) => r.status === 'pass').length,
    };
  });

  let sum = 0;
  let weights = 0;
  for (const cat of categories) {
    if (cat.score === null) continue;
    const weight = CATEGORIES.find((c) => c.key === cat.key)?.weight ?? 0;
    sum += cat.score * weight;
    weights += weight;
  }
  const overall = weights ? Math.round(sum / weights) : 0;

  const failed = results.filter((r) => r.status === 'fail');
  return {
    overall,
    band: band(overall),
    categories,
    counts: {
      critical: failed.filter((r) => r.severity === 'critical').length,
      warning: failed.filter((r) => r.severity === 'warning').length,
      tip: failed.filter((r) => r.severity === 'tip').length,
      passed: results.filter((r) => r.status === 'pass').length,
    },
  };
}
