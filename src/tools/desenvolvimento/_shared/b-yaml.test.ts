import { describe, expect, it } from 'vitest';
import { analyzeYaml, excerpt, toYaml } from './b-yaml';

describe('analyzeYaml', () => {
  it('lê YAML válido', () => {
    const r = analyzeYaml('nome: Ana\nidade: 30\ntags:\n  - a\n  - b\n');
    expect(r.errors).toEqual([]);
    expect(r.docs).toEqual([{ nome: 'Ana', idade: 30, tags: ['a', 'b'] }]);
  });

  it('lê vários documentos', () => {
    expect(analyzeYaml('a: 1\n---\nb: 2\n').docs).toEqual([{ a: 1 }, { b: 2 }]);
  });

  it('aponta erro de indentação com linha', () => {
    const r = analyzeYaml('a:\n  b: 1\n c: 2\n');
    expect(r.errors.length).toBeGreaterThan(0);
    expect(r.errors[0].line).toBe(3);
  });

  it('aponta chave repetida e tabulação', () => {
    expect(analyzeYaml('x: 1\nx: 2\n').errors[0].code).toBe('DUPLICATE_KEY');
    expect(analyzeYaml('a:\n\tb: 1\n').errors[0].code).toBe('TAB_AS_INDENT');
  });

  it('trata texto vazio', () => {
    expect(analyzeYaml('# só comentário\n').docs).toEqual([]);
  });
});

describe('toYaml e excerpt', () => {
  it('gera YAML', () => {
    expect(toYaml({ a: [1, 2], b: { c: 'x' } })).toBe(
      'a:\n  - 1\n  - 2\nb:\n  c: x\n',
    );
  });
  it('mostra o trecho com ^', () => {
    expect(excerpt('a: 1\nb: 2\nc: 3', 2, 3)).toBe(
      ' 1 | a: 1\n 2 | b: 2\n   |   ^',
    );
  });
});
