import { describe, expect, it } from 'vitest';
import { analyze, bandFor, countSyllables, fleschPt } from './lib';

describe('countSyllables', () => {
  it.each([
    ['casa', 2],
    ['computador', 4],
    ['saúde', 3],
    ['pão', 1],
    ['mãe', 1],
    ['muito', 2],
    ['queijo', 2],
    ['guerra', 2],
    ['quando', 2],
    ['água', 2],
    ['português', 3],
    ['ideia', 3],
    ['coelho', 3],
    ['país', 2],
    ['Uruguai', 3],
    ['paralelepípedo', 7],
    ['a', 1],
    ['psicologia', 5],
    ['legibilidade', 6],
    ['céu', 1],
    ['partiu', 2],
  ])('%s → %i', (word, n) => {
    expect(countSyllables(word)).toBe(n);
  });
});

describe('flesch', () => {
  it('aplica a fórmula de Martins et al.', () => {
    expect(fleschPt(10, 2)).toBeCloseTo(248.835 - 10.15 - 169.2, 6);
  });

  it('faixas', () => {
    expect(bandFor(90).label).toBe('Muito fácil');
    expect(bandFor(75).label).toBe('Muito fácil');
    expect(bandFor(60).label).toBe('Fácil');
    expect(bandFor(30).label).toBe('Difícil');
    expect(bandFor(-10).label).toBe('Muito difícil');
  });

  it('texto simples é fácil', () => {
    const r = analyze('O gato bebe leite. A casa é azul. Eu vi o sol.');
    expect(r?.sentences).toBe(3);
    expect(r?.band.label).toBe('Muito fácil');
  });

  it('texto rebuscado é difícil', () => {
    const r = analyze(
      'A implementação de metodologias interdisciplinares contemporâneas possibilita a compreensão aprofundada das características socioeconômicas regionais, considerando particularidades institucionais historicamente constituídas.',
    );
    expect(r && r.score < 25).toBe(true);
    expect(r?.longWords).toContain('implementação');
  });

  it('vazio retorna null', () => {
    expect(analyze('   ')).toBeNull();
    expect(analyze('123 456')).toBeNull();
  });

  it('marca frases longas', () => {
    const longa = `${Array(30).fill('palavra').join(' ')}.`;
    expect(analyze(`Curta. ${longa}`)?.longSentences).toHaveLength(1);
  });
});
