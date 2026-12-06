import { describe, expect, it } from 'vitest';
import { defaultOptions, minifyJs } from './lib';

describe('minifyJs', () => {
  it('minifica e renomeia variáveis locais', async () => {
    const r = await minifyJs(
      'function soma(primeiro, segundo) {\n  // soma\n  return primeiro + segundo;\n}\nconsole.log(soma(1, 2));',
      defaultOptions,
    );
    expect(r.error).toBeUndefined();
    expect(r.code.length).toBeLessThan(60);
    expect(r.code).not.toContain('primeiro');
  });

  it('remove console quando pedido', async () => {
    const r = await minifyJs('console.log("x"); window.a = 1;', {
      ...defaultOptions,
      dropConsole: true,
    });
    expect(r.code).not.toContain('console');
  });

  it('mantém comentário de licença', async () => {
    const r = await minifyJs('/*! MIT */\nwindow.a = 1;', defaultOptions);
    expect(r.code).toContain('/*! MIT */');
  });

  it('aceita módulos', async () => {
    const r = await minifyJs('export const a = 1 + 2;', {
      ...defaultOptions,
      module: true,
    });
    expect(r.code).toBe('export const a=3;');
  });

  it('informa linha e coluna do erro', async () => {
    const r = await minifyJs('const a = 1;\nconst b = ;', defaultOptions);
    expect(r.error?.line).toBe(2);
    expect(r.error?.column).toBeGreaterThan(0);
  });
});
