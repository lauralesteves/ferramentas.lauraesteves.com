/** Result[] -> relatório em Markdown. Puro. */

import { SITE_URL } from '../../../config';
import { findTool } from '../../catalog';
import {
  CATEGORIES,
  type Result,
  SEVERITY_LABEL,
  sortProblems,
} from './checks';
import { DISCLAIMER, type Score } from './score';

export interface ReportInput {
  results: Result[];
  score: Score;
  url?: string;
  keyword?: string;
  /** Data do relatório (padrão: agora). */
  date?: Date;
}

const categoryLabel = (key: Result['category']) =>
  CATEGORIES.find((c) => c.key === key)?.label ?? key;

/** Evita que `<title>` e afins virem HTML no visualizador de Markdown. */
const md = (text: string) => text.replace(/([<>*_`|[\]])/g, '\\$1');

export function toolLink(slug?: string): string | null {
  if (!slug) return null;
  const tool = findTool(slug);
  return tool ? `[${tool.name}](${SITE_URL}/${tool.slug})` : null;
}

export function buildReport({
  results,
  score,
  url,
  keyword,
  date = new Date(),
}: ReportInput): string {
  const lines: string[] = ['# Relatório de SEO on-page', ''];
  if (url?.trim()) lines.push(`- **URL:** ${url.trim()}`);
  if (keyword?.trim()) lines.push(`- **Palavra-chave:** ${md(keyword.trim())}`);
  lines.push(
    `- **Data:** ${new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(date)}`,
    '',
    `## Nota geral: ${score.overall}/100 (${score.band})`,
    '',
    `- Críticos: ${score.counts.critical}`,
    `- Avisos: ${score.counts.warning}`,
    `- Dicas: ${score.counts.tip}`,
    `- Aprovados: ${score.counts.passed}`,
    '',
    '| Categoria | Nota |',
    '|-|-|',
    ...score.categories.map(
      (c) => `| ${c.label} | ${c.score === null ? 'n/a' : `${c.score}/100`} |`,
    ),
    '',
  );

  const problems = sortProblems(results);
  lines.push(`## Problemas (${problems.length})`, '');
  if (problems.length === 0) lines.push('Nenhum problema encontrado.', '');
  for (const r of problems) {
    lines.push(
      `### [${SEVERITY_LABEL[r.severity]}] ${md(r.title)}`,
      '',
      `- **Categoria:** ${categoryLabel(r.category)}`,
      `- **O que encontramos:** ${md(r.found)}`,
    );
    if (r.fix) lines.push(`- **Como corrigir:** ${md(r.fix)}`);
    const link = toolLink(r.tool);
    if (link) lines.push(`- **Ferramenta:** ${link}`);
    for (const item of r.items ?? []) lines.push(`  - ${md(item)}`);
    lines.push('');
  }

  const passed = results.filter((r) => r.status === 'pass');
  lines.push(`## Aprovados (${passed.length})`, '');
  for (const r of passed) lines.push(`- ${md(r.title)}: ${md(r.found)}`);
  lines.push('', `_${DISCLAIMER}_`, '');
  return lines.join('\n');
}
