/** Média ponderada de avaliações e quanto falta para passar. */

export interface Assessment {
  /** NaN quando a nota ainda não saiu. */
  grade: number;
  weight: number;
}

export interface Settings {
  /** Média para aprovação direta (ex.: 7). */
  passing: number;
  /** Média mínima para ter direito à final (0 = sempre pode fazer). */
  finalMinimum: number;
  /** Média exigida depois da final (ex.: 5). */
  finalTarget: number;
  /** Peso da média do período na conta da final (ex.: 1). */
  averageWeight: number;
  /** Peso da prova final (ex.: 1). */
  finalWeight: number;
  maxGrade: number;
}

export const DEFAULT_SETTINGS: Settings = {
  passing: 7,
  finalMinimum: 0,
  finalTarget: 5,
  averageWeight: 1,
  finalWeight: 1,
  maxGrade: 10,
};

export type Status = 'vazio' | 'aprovado' | 'final' | 'reprovado' | 'parcial';

export interface GradeResult {
  status: Status;
  /** Média ponderada das notas já lançadas. */
  average: number;
  /** Média considerando todos os pesos (notas faltantes valem 0). */
  guaranteed: number;
  knownWeight: number;
  pendingWeight: number;
  /** Nota média necessária nas avaliações pendentes para passar direto. */
  neededPending: number;
  /** Nota necessária na final (quando status = final). */
  neededFinal: number;
}

/** Nota necessária na final: (M·pm + F·pf)/(pm+pf) ≥ alvo. */
export function finalNeeded(average: number, s: Settings): number {
  const { averageWeight: pm, finalWeight: pf, finalTarget } = s;
  if (!(pf > 0) || !(pm >= 0)) return Number.NaN;
  return (finalTarget * (pm + pf) - average * pm) / pf;
}

export function evaluate(
  items: Assessment[],
  settings: Settings = DEFAULT_SETTINGS,
): GradeResult {
  const valid = items.filter((i) => Number.isFinite(i.weight) && i.weight > 0);
  const known = valid.filter(
    (i) =>
      Number.isFinite(i.grade) && i.grade >= 0 && i.grade <= settings.maxGrade,
  );
  const knownWeight = known.reduce((sum, i) => sum + i.weight, 0);
  const totalWeight = valid.reduce((sum, i) => sum + i.weight, 0);
  const pendingWeight = totalWeight - knownWeight;
  const sum = known.reduce((acc, i) => acc + i.grade * i.weight, 0);
  const average = knownWeight > 0 ? sum / knownWeight : Number.NaN;
  const guaranteed = totalWeight > 0 ? sum / totalWeight : Number.NaN;

  const base: GradeResult = {
    status: 'vazio',
    average,
    guaranteed,
    knownWeight,
    pendingWeight,
    neededPending: Number.NaN,
    neededFinal: Number.NaN,
  };
  if (totalWeight === 0 || knownWeight === 0) return base;

  if (pendingWeight > 0) {
    return {
      ...base,
      status: 'parcial',
      neededPending: (settings.passing * totalWeight - sum) / pendingWeight,
    };
  }
  if (average >= settings.passing) return { ...base, status: 'aprovado' };
  if (average < settings.finalMinimum) return { ...base, status: 'reprovado' };
  return {
    ...base,
    status: 'final',
    neededFinal: finalNeeded(average, settings),
  };
}
