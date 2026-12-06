import { describe, expect, it } from 'vitest';
import { checkBalance, EXAMPLES, runJsonPath, SAMPLE, toDotPath } from './lib';

describe('toDotPath', () => {
  it('converte colchetes em ponto quando possível', () => {
    expect(toDotPath("$['loja']['livros'][0]['titulo']")).toBe(
      '$.loja.livros[0].titulo',
    );
    expect(toDotPath("$['nome completo']")).toBe("$['nome completo']");
  });
});

describe('checkBalance', () => {
  it('acha colchetes e aspas abertos', () => {
    expect(checkBalance('$.a[0]')).toBeNull();
    expect(checkBalance('$..[')).not.toBeNull();
    expect(checkBalance("$['a]")).not.toBeNull();
    expect(checkBalance('$.a)')).not.toBeNull();
  });
});

describe('runJsonPath', () => {
  it('filtra por preço', () => {
    const r = runJsonPath(SAMPLE, '$.loja.livros[?(@.preco < 40)].titulo');
    expect(r.matches.map((m) => m.value)).toEqual([
      'Dom Casmurro',
      'Pequeno Manual Antirracista',
    ]);
    expect(r.matches[0].path).toBe('$.loja.livros[0].titulo');
    expect(r.matches[0].pointer).toBe('/loja/livros/0/titulo');
  });
  it('busca recursiva', () => {
    expect(runJsonPath(SAMPLE, '$..preco').matches).toHaveLength(5);
  });
  it('todos os exemplos funcionam', () => {
    for (const ex of EXAMPLES) {
      const r = runJsonPath(SAMPLE, ex.path);
      expect(r.pathError, ex.path).toBeUndefined();
      expect(r.matches.length, ex.path).toBeGreaterThan(0);
    }
  });
  it('erros de JSON e de expressão', () => {
    expect(runJsonPath('{', '$').jsonError).toBeDefined();
    expect(runJsonPath('{}', 'loja').pathError).toBeDefined();
    expect(runJsonPath('{}', '$..[').pathError).toBeDefined();
  });
  it('não executa código arbitrário', () => {
    const r = runJsonPath(
      '{"a":[{"b":1}]}',
      '$.a[?(@.constructor.constructor("return 1")())]',
    );
    expect(r.matches).toEqual([]);
  });
});
