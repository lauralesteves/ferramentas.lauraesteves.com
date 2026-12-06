/** Coeficiente de rendimento (CR): média das notas ponderada pela carga. */

export interface Course {
  grade: number;
  weight: number;
}

export interface CrResult {
  cr: number;
  totalWeight: number;
  counted: number;
  passed: number;
  failed: number;
  /** Disciplinas ignoradas por dados incompletos ou inválidos. */
  invalid: number;
}

export const isValidCourse = (c: Course, maxGrade = 10) =>
  Number.isFinite(c.grade) &&
  Number.isFinite(c.weight) &&
  c.grade >= 0 &&
  c.grade <= maxGrade &&
  c.weight > 0;

export function computeCr(
  courses: Course[],
  passing = 5,
  maxGrade = 10,
): CrResult {
  let sum = 0;
  let totalWeight = 0;
  let counted = 0;
  let passed = 0;
  let invalid = 0;
  for (const c of courses) {
    const empty = Number.isNaN(c.grade) && Number.isNaN(c.weight);
    if (empty) continue;
    if (!isValidCourse(c, maxGrade)) {
      invalid += 1;
      continue;
    }
    sum += c.grade * c.weight;
    totalWeight += c.weight;
    counted += 1;
    if (c.grade >= passing) passed += 1;
  }
  return {
    cr: totalWeight > 0 ? sum / totalWeight : Number.NaN,
    totalWeight,
    counted,
    passed,
    failed: counted - passed,
    invalid,
  };
}

/**
 * Nota média necessária nas próximas disciplinas (de peso `nextWeight`) para
 * chegar ao CR `target`. Pode ser > 10 (impossível) ou < 0 (já garantido).
 */
export function gradeNeeded(
  current: CrResult,
  target: number,
  nextWeight: number,
): number {
  if (!(nextWeight > 0) || !Number.isFinite(target)) return Number.NaN;
  const currentSum = Number.isFinite(current.cr)
    ? current.cr * current.totalWeight
    : 0;
  return (
    (target * (current.totalWeight + nextWeight) - currentSum) / nextWeight
  );
}
