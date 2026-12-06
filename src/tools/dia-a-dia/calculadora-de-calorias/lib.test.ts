import { describe, expect, it } from 'vitest';
import { bmi, bmiLabel, bmr, goals, type Inputs, tdee, validate } from './lib';

const homem: Inputs = {
  sex: 'masculino',
  age: 30,
  weightKg: 80,
  heightCm: 180,
  activityFactor: 1.55,
};

describe('calorias (Mifflin-St Jeor)', () => {
  it('calcula a TMB', () => {
    expect(bmr(homem)).toBe(1780);
    expect(bmr({ ...homem, sex: 'feminino' })).toBe(1614);
  });

  it('aplica o fator de atividade', () => {
    expect(tdee(homem)).toBeCloseTo(2759);
  });

  it('gera metas e avisa abaixo do mínimo', () => {
    const r = goals(homem);
    expect(r.find((g) => g.id === 'manter')?.kcal).toBe(2759);
    expect(r.find((g) => g.id === 'perder')?.kcal).toBe(2259);
    const leve = goals({
      sex: 'feminino',
      age: 70,
      weightKg: 45,
      heightCm: 150,
      activityFactor: 1.2,
    });
    expect(leve.find((g) => g.id === 'perder')?.belowMinimum).toBe(true);
  });

  it('valida e calcula IMC', () => {
    expect(validate(homem)).toBeNull();
    expect(validate({ ...homem, age: 10 })).toMatch(/15 a 100/);
    expect(bmi(80, 180)).toBeCloseTo(24.69, 2);
    expect(bmiLabel(24.69)).toBe('peso adequado');
  });
});
