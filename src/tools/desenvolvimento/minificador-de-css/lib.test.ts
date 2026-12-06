import { describe, expect, it } from 'vitest';
import { defaultOptions, findProblems, minifyCss } from './lib';

describe('minifyCss', () => {
  it('minifica e mescla regras', () => {
    const r = minifyCss(
      'a { color: #ff0000; margin: 0px; }\n/* comentário */\na { padding: 0 }',
      defaultOptions,
    );
    expect(r.css).toBe('a{color:red;margin:0;padding:0}');
    expect(r.problems).toEqual([]);
  });
  it('mantém comentários de licença quando pedido', () => {
    expect(minifyCss('/*! MIT */ a{color:red}', defaultOptions).css).toContain(
      '/*! MIT */',
    );
    expect(
      minifyCss('/*! MIT */ a{color:red}', {
        ...defaultOptions,
        keepLicense: false,
      }).css,
    ).toBe('a{color:red}');
  });
  it('preserva espaços que importam', () => {
    expect(
      minifyCss('.a :hover { width: calc(100% - 10px) }', defaultOptions).css,
    ).toBe('.a :hover{width:calc(100% - 10px)}');
  });
  it('sem reestruturar, mantém regras separadas', () => {
    expect(
      minifyCss('a{color:red}b{color:blue}a{margin:0}', {
        ...defaultOptions,
        restructure: false,
      }).css,
    ).toBe('a{color:red}b{color:#00f}a{margin:0}');
  });
});

describe('findProblems', () => {
  it('aponta linha e coluna', () => {
    const [p] = findProblems('a { color: red; }\n}} b { color: blue }');
    expect(p.line).toBe(2);
  });
  it('aponta chave sem fechar', () => {
    expect(findProblems('a { color: red').length).toBeGreaterThan(0);
  });
});
