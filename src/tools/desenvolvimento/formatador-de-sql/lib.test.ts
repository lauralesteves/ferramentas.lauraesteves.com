import { describe, expect, it } from 'vitest';
import { describeSqlError, formatSql, minifySql } from './lib';

describe('formatSql', () => {
  it('quebra e indenta com palavras-chave em maiúsculas', () => {
    const out = formatSql(
      'select id, nome from clientes where ativo = 1 order by nome',
      {
        dialect: 'sql',
        keywordCase: 'upper',
        indent: '2',
      },
    );
    expect(out).toBe(
      [
        'SELECT',
        '  id,',
        '  nome',
        'FROM',
        '  clientes',
        'WHERE',
        '  ativo = 1',
        'ORDER BY',
        '  nome',
      ].join('\n'),
    );
  });

  it('usa tab quando pedido', () => {
    const out = formatSql('SELECT a FROM b', {
      dialect: 'postgresql',
      keywordCase: 'lower',
      indent: 'tab',
    });
    expect(out).toBe('select\n\ta\nfrom\n\tb');
  });

  it('lança erro para SQL que não interpreta', () => {
    expect(() =>
      formatSql('SELECT "abc', {
        dialect: 'sql',
        keywordCase: 'preserve',
        indent: '2',
      }),
    ).toThrow();
  });
});

describe('minifySql', () => {
  it('remove comentários e espaços, preservando strings', () => {
    expect(
      minifySql("SELECT a ,  b -- comentário\nFROM t /* x */ WHERE c = 'a  b'"),
    ).toBe("SELECT a, b FROM t WHERE c = 'a  b'");
  });
});

describe('describeSqlError', () => {
  it('traduz posição', () => {
    expect(
      describeSqlError('Parse error: Unexpected "@@" at line 2 column 5.'),
    ).toMatch(/linha 2, coluna 5 \(trecho "@@"\)/);
  });
});
