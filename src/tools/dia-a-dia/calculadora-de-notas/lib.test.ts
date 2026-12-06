import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, evaluate, finalNeeded } from './lib';

const nan = Number.NaN;

describe('calculadora de notas', () => {
  it('aprova com média ponderada ≥ 7', () => {
    const r = evaluate([
      { grade: 8, weight: 2 },
      { grade: 6, weight: 1 },
    ]);
    expect(r.average).toBeCloseTo(22 / 3);
    expect(r.status).toBe('aprovado');
  });

  it('calcula a final no modelo (M + F)/2 ≥ 5', () => {
    const r = evaluate([
      { grade: 4, weight: 1 },
      { grade: 5, weight: 1 },
    ]);
    expect(r.status).toBe('final');
    expect(r.neededFinal).toBeCloseTo(5.5);
  });

  it('modelo com pesos 6/4 e alvo 5', () => {
    const s = { ...DEFAULT_SETTINGS, averageWeight: 6, finalWeight: 4 };
    expect(finalNeeded(4, s)).toBeCloseTo((50 - 24) / 4);
  });

  it('reprova abaixo do mínimo para final', () => {
    const r = evaluate([{ grade: 2, weight: 1 }], {
      ...DEFAULT_SETTINGS,
      finalMinimum: 3,
    });
    expect(r.status).toBe('reprovado');
  });

  it('diz quanto falta nas avaliações pendentes', () => {
    const r = evaluate([
      { grade: 6, weight: 1 },
      { grade: nan, weight: 1 },
    ]);
    expect(r.status).toBe('parcial');
    expect(r.neededPending).toBe(8);
    expect(r.guaranteed).toBe(3);
  });

  it('sem notas fica vazio', () => {
    expect(evaluate([{ grade: nan, weight: 1 }]).status).toBe('vazio');
  });
});
