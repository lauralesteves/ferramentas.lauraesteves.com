import { describe, expect, it } from 'vitest';
import { defaultOptions, minifyHtml } from './lib';

const min = (html: string, opts = {}) =>
  minifyHtml(html, { ...defaultOptions, ...opts });

describe('minifyHtml', () => {
  it('remove comentários e espaços entre blocos', () => {
    expect(
      min(
        '<!DOCTYPE html>\n<html>\n  <body>\n    <!-- oi -->\n    <p>Olá   mundo</p>\n  </body>\n</html>\n',
      ),
    ).toBe('<!DOCTYPE html><html><body><p>Olá mundo</p></body></html>');
  });

  it('mantém um espaço entre elementos inline', () => {
    expect(min('<p>Um <b>dois</b>   <i>três</i></p>')).toBe(
      '<p>Um <b>dois</b> <i>três</i></p>',
    );
  });

  it('preserva pre, textarea, script e style', () => {
    const pre = '<pre>  a\n    b  </pre>';
    expect(min(`<div>\n${pre}\n</div>`)).toBe(`<div>${pre}</div>`);
    const ta = '<textarea>\n  x  </textarea>';
    expect(min(ta)).toBe(ta);
    const script =
      '<script>\n  if (a < b) { x = "<!-- não é comentário -->"; }\n</script>';
    expect(min(script)).toBe(script);
    expect(min('<style>\n a > b { color: red }\n</style>')).toBe(
      '<style>\n a > b { color: red }\n</style>',
    );
  });

  it('mantém comentários condicionais', () => {
    expect(min('<!--[if IE]><p>IE</p><![endif]-->')).toBe(
      '<!--[if IE]><p>IE</p><![endif]-->',
    );
  });

  it('limpa atributos', () => {
    expect(
      min('<input   type="text"  disabled="disabled"\n  value="a b">'),
    ).toBe('<input disabled value="a b">');
    expect(min('<script type="text/javascript" src="a.js"></script>')).toBe(
      '<script src="a.js"></script>',
    );
    expect(
      min('<a href="/x" class="btn">x</a>', { removeAttributeQuotes: true }),
    ).toBe('<a href=/x class=btn>x</a>');
  });

  it('respeita aspas com > dentro de atributos', () => {
    expect(min('<div title="a > b"  >x</div>')).toBe(
      '<div title="a > b">x</div>',
    );
  });

  it('modo agressivo junta tudo', () => {
    expect(
      min('<span>a</span> <span>b</span>', { aggressiveWhitespace: true }),
    ).toBe('<span>a</span><span>b</span>');
  });

  it('pode manter comentários', () => {
    expect(min('<p>a</p><!-- x --><p>b</p>', { removeComments: false })).toBe(
      '<p>a</p><!-- x --><p>b</p>',
    );
  });
});
