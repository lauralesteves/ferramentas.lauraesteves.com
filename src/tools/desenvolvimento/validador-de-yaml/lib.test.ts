import { describe, expect, it } from 'vitest';
import { measure, typeName, validateYaml } from './lib';

describe('validateYaml', () => {
  it('valida e resume', () => {
    const r = validateYaml(
      'servidor:\n  porta: 8080\n  hosts:\n    - a\n    - b\n',
    );
    expect(r.valid).toBe(true);
    expect(r.documents).toBe(1);
    expect(r.rootTypes).toEqual(['mapa']);
    expect(r.keys).toBe(3);
    expect(r.depth).toBe(3);
    expect(r.formatted).toBe(
      'servidor:\n  porta: 8080\n  hosts:\n    - a\n    - b\n',
    );
  });

  it('reprova YAML com erro e não formata', () => {
    const r = validateYaml('a: [1, 2\nb: 3\n');
    expect(r.valid).toBe(false);
    expect(r.errors[0].line).toBeGreaterThan(0);
    expect(r.formatted).toBe('');
  });

  it('formata com 4 espaços e vários documentos', () => {
    expect(validateYaml('a:\n  b: 1\n---\n- x\n', 4).formatted).toBe(
      'a:\n    b: 1\n---\n- x\n',
    );
  });
});

describe('helpers', () => {
  it('nomeia tipos', () => {
    expect(typeName([])).toBe('lista');
    expect(typeName({})).toBe('mapa');
    expect(typeName('x')).toBe('texto');
    expect(typeName(null)).toBe('vazio');
  });
  it('mede', () => {
    expect(measure({ a: { b: 1 }, c: [1] })).toEqual({ keys: 3, depth: 2 });
  });
});
