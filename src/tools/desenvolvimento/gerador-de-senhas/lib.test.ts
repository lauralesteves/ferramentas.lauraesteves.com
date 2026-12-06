import { describe, expect, it } from 'vitest';
import {
  activeSets,
  crackTime,
  entropyBits,
  generatePassword,
  type PasswordOptions,
  poolSize,
  randomInt,
  strength,
} from './lib';

const opts = (over: Partial<PasswordOptions> = {}): PasswordOptions => ({
  length: 16,
  sets: { lower: true, upper: true, digits: true, symbols: true },
  excludeAmbiguous: false,
  ...over,
});

describe('randomInt', () => {
  it('rejeita valores na faixa enviesada', () => {
    // max = 3: limite = 2^32 - (2^32 % 3) = 4294967295. O valor 4294967295 é rejeitado.
    const values = [4294967295, 7];
    const source = (a: Uint32Array) => {
      a[0] = values.shift() as number;
      return a;
    };
    expect(randomInt(3, source)).toBe(1);
    expect(values).toEqual([]);
  });

  it('fica dentro do intervalo', () => {
    for (let i = 0; i < 1000; i++) {
      const n = randomInt(7);
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(7);
    }
  });
});

describe('generatePassword', () => {
  it('respeita tamanho e inclui todos os conjuntos', () => {
    for (let i = 0; i < 50; i++) {
      const p = generatePassword(opts({ length: 8 }));
      expect(p).toHaveLength(8);
      expect(p).toMatch(/[a-z]/);
      expect(p).toMatch(/[A-Z]/);
      expect(p).toMatch(/\d/);
      expect(p).toMatch(/[^a-zA-Z0-9]/);
    }
  });

  it('remove ambíguos e excluídos', () => {
    const o = opts({ length: 200, excludeAmbiguous: true, exclude: 'abc' });
    const p = generatePassword(o);
    expect(p).not.toMatch(/[Il1O0oabc]/);
  });

  it('retorna vazio sem conjuntos', () => {
    expect(
      generatePassword(
        opts({
          sets: { lower: false, upper: false, digits: false, symbols: false },
        }),
      ),
    ).toBe('');
  });
});

describe('força', () => {
  it('calcula o tamanho do conjunto e a entropia', () => {
    expect(
      poolSize(
        opts({
          sets: { lower: true, upper: false, digits: true, symbols: false },
        }),
      ),
    ).toBe(36);
    expect(activeSets(opts()).length).toBe(4);
    expect(entropyBits(10, 2)).toBe(10);
    expect(entropyBits(0, 50)).toBe(0);
  });

  it('classifica a força', () => {
    expect(strength(20).label).toBe('Muito fraca');
    expect(strength(50).label).toBe('Razoável');
    expect(strength(128).label).toBe('Muito forte');
  });

  it('estima o tempo para quebrar', () => {
    expect(crackTime(10)).toBe('menos de 1 segundo');
    expect(crackTime(40)).toBe('54 segundos');
    expect(crackTime(300)).toBe('mais de 1 bilhão de anos');
  });
});
