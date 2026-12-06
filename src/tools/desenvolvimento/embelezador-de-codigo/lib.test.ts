import { describe, expect, it } from 'vitest';
import {
  BeautifyError,
  type BeautifyOptions,
  beautify,
  cleanPrettierMessage,
  guessLanguage,
} from './lib';

const opts: BeautifyOptions = {
  indent: '2',
  printWidth: 80,
  singleQuote: true,
  semi: true,
};

describe('beautify', () => {
  it('formata JavaScript', async () => {
    expect(
      await beautify(
        'const a={b:1,c:"x"};function f(){return a}',
        'javascript',
        opts,
      ),
    ).toBe("const a = { b: 1, c: 'x' };\nfunction f() {\n  return a;\n}");
  });

  it('formata TypeScript sem ponto e vírgula', async () => {
    expect(
      await beautify('let x:number=1', 'typescript', { ...opts, semi: false }),
    ).toBe('let x: number = 1');
  });

  it('formata JSON, CSS e HTML', async () => {
    expect(
      await beautify('{"a":[1,2]}', 'json', { ...opts, indent: '4' }),
    ).toBe('{ "a": [1, 2] }');
    expect(await beautify('a{color:red;margin:0}', 'css', opts)).toBe(
      'a {\n  color: red;\n  margin: 0;\n}',
    );
    expect(await beautify('<div><p>Oi</p></div>', 'html', opts)).toBe(
      '<div><p>Oi</p></div>',
    );
  });

  it('formata SQL e XML', async () => {
    expect(await beautify('select a from b', 'sql', opts)).toBe(
      'SELECT\n  a\nFROM\n  b',
    );
    expect(await beautify('<a><b>1</b></a>', 'xml', opts)).toBe(
      '<a>\n  <b>1</b>\n</a>',
    );
  });

  it('informa linha e coluna do erro', async () => {
    const error = await beautify('const = 1;', 'javascript', opts).catch(
      (e) => e,
    );
    expect(error).toBeInstanceOf(BeautifyError);
    expect(error.line).toBe(1);
    expect(error.message).not.toContain('\n');
  });
});

describe('utilitários', () => {
  it('limpa a mensagem do Prettier', () => {
    expect(
      cleanPrettierMessage('Unexpected token (1:7)\n> 1 | const = 1;'),
    ).toBe('Unexpected token');
  });

  it('adivinha a linguagem', () => {
    expect(guessLanguage('{"a":1}')).toBe('json');
    expect(guessLanguage('<?xml version="1.0"?><a/>')).toBe('xml');
    expect(guessLanguage('<div>oi</div>')).toBe('html');
    expect(guessLanguage('SELECT 1')).toBe('sql');
    expect(guessLanguage('body { color: red }')).toBe('css');
    expect(guessLanguage('$c: red; a { &:hover { color: $c } }')).toBe('scss');
    expect(guessLanguage('const x: number = 1')).toBe('typescript');
    expect(guessLanguage('const x = 1')).toBe('javascript');
  });
});
