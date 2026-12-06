import { describe, expect, it } from 'vitest';
import { jsonErrorPosition, jsonToYaml, yamlToJson } from './lib';

describe('yamlToJson', () => {
  it('converte com tipos', () => {
    expect(
      yamlToJson('nome: Ana\nativo: true\nidade: 30\nnada: ~\n', 0).output,
    ).toBe('{"nome":"Ana","ativo":true,"idade":30,"nada":null}');
  });
  it('vários documentos viram lista', () => {
    expect(yamlToJson('a: 1\n---\nb: 2\n', 0).output).toBe('[{"a":1},{"b":2}]');
  });
  it('resolve âncoras e aliases', () => {
    expect(yamlToJson('base: &b\n  x: 1\ncopia: *b\n', 0).output).toBe(
      '{"base":{"x":1},"copia":{"x":1}}',
    );
  });
  it('mostra erros', () => {
    const r = yamlToJson('a: [1\n', 2);
    expect(r.output).toBe('');
    expect(r.errors.length).toBeGreaterThan(0);
  });
});

describe('jsonToYaml', () => {
  it('converte', () => {
    expect(jsonToYaml('{"a":[1,2],"b":{"c":"x y"}}', 2).output).toBe(
      'a:\n  - 1\n  - 2\nb:\n  c: x y\n',
    );
  });
  it('aponta erro de JSON', () => {
    const r = jsonToYaml('{\n  "a": 1,\n}', 2);
    expect(r.jsonError).toBeDefined();
    expect(r.jsonError?.line).toBe(3);
  });
  it('calcula posição a partir de "position"', () => {
    expect(
      jsonErrorPosition('{\n"a":}', 'Unexpected token } at position 6'),
    ).toEqual({
      line: 2,
      column: 5,
    });
  });
});
