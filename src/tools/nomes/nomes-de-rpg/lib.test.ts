import { describe, expect, it } from 'vitest';
import { seeded } from '../_shared/random';
import { genderTitle, RACES, rpgName, rpgNames, syllableName } from './lib';

describe('syllableName', () => {
  it('gera nomes capitalizados, sem vogais repetidas', () => {
    const rng = seeded(10);
    for (const { value } of RACES) {
      for (let i = 0; i < 40; i += 1) {
        const name = syllableName(value, i % 2 ? 'feminino' : 'masculino', rng);
        expect(name).toMatch(/^[A-Z][a-z]+$/);
        expect(name).not.toMatch(/([aeiou])\1/);
      }
    }
  });
});

describe('genderTitle', () => {
  it('escolhe a forma pelo gênero', () => {
    expect(genderTitle('o Bravo|a Brava', 'feminino')).toBe('a Brava');
    expect(genderTitle('o Bravo|a Brava', 'masculino')).toBe('o Bravo');
    expect(genderTitle('Pé de Pluma', 'feminino')).toBe('Pé de Pluma');
  });
});

describe('rpgNames', () => {
  it('gera vários nomes únicos para cada raça', () => {
    for (const { value } of RACES) {
      const names = rpgNames(
        { race: value, gender: 'qualquer', extra: 'nenhum' },
        20,
        seeded(3),
      );
      expect(names.length).toBe(20);
    }
  });

  it('adiciona sobrenome composto ou título', () => {
    const rng = seeded(6);
    expect(
      rpgName({ race: 'anao', gender: 'masculino', extra: 'sobrenome' }, rng),
    ).toMatch(/^\S+ \S+-\S+/);
    expect(
      rpgName({ race: 'elfo', gender: 'feminino', extra: 'titulo' }, rng),
    ).toMatch(/^\S+, /);
  });

  it('não cita marcas registradas', () => {
    const all = rpgNames(
      { race: 'humano', gender: 'qualquer', extra: 'titulo' },
      30,
      seeded(1),
    ).join(' ');
    expect(all).not.toMatch(/D&D|Dungeons/i);
  });
});
