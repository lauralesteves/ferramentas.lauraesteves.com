import { describe, expect, it } from 'vitest';
import { formatXml, readParserError, tokenizeXml } from './a-xml';

describe('tokenizeXml', () => {
  it('separa tags, texto, comentários e CDATA', () => {
    const types = tokenizeXml(
      '<?xml version="1.0"?><a x="1>2"><!-- c --><b/><![CDATA[<x>]]>t</a>',
    ).map((t) => t.type);
    expect(types).toEqual([
      'decl',
      'open',
      'comment',
      'self',
      'cdata',
      'text',
      'close',
    ]);
  });
});

describe('formatXml', () => {
  it('indenta preservando ordem e aspas dos atributos', () => {
    const out = formatXml(
      '<root z=\'1\' a="2"><item id="1">Olá</item><vazio/><grupo><x>1</x></grupo></root>',
      { indent: '  ' },
    );
    expect(out).toBe(
      [
        '<root z=\'1\' a="2">',
        '  <item id="1">Olá</item>',
        '  <vazio/>',
        '  <grupo>',
        '    <x>1</x>',
        '  </grupo>',
        '</root>',
      ].join('\n'),
    );
  });

  it('junta elementos vazios abertos e fechados', () => {
    expect(formatXml('<a><b></b></a>', { indent: '\t' })).toBe(
      '<a>\n\t<b></b>\n</a>',
    );
  });

  it('minifica removendo espaços entre tags', () => {
    expect(
      formatXml('<a>\n  <b  c="d e"\n   f="g" />\n  <c> oi </c>\n</a>', {
        indent: '  ',
        minify: true,
      }),
    ).toBe('<a><b c="d e" f="g"/><c>oi</c></a>');
  });
});

describe('readParserError', () => {
  it('entende o formato do Chrome', () => {
    expect(
      readParserError(
        'This page contains the following errors:error on line 3 at column 5: Opening and ending tag mismatch: a line 1 and b Below is a rendering of the page up to the first error.',
      ),
    ).toEqual({
      line: 3,
      column: 5,
      message: 'Opening and ending tag mismatch: a line 1 and b',
    });
  });

  it('entende o formato do Firefox', () => {
    expect(
      readParserError(
        'XML Parsing Error: mismatched tag. Expected: </a>.\nLocation: about:blank\nLine Number 2, Column 3:',
      ),
    ).toMatchObject({
      line: 2,
      column: 3,
      message: 'mismatched tag. Expected: </a>.',
    });
  });
});
