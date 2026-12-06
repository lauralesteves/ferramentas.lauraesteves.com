import { describe, expect, it } from 'vitest';
import { decodeHtml, encodeHtml, NAMED, stripTags } from './lib';

describe('encodeHtml', () => {
  it('escapa só o essencial por padrão', () => {
    expect(
      encodeHtml(`<a href="x">Olá & 'tchau'</a>`, {
        scope: 'essenciais',
        style: 'nome',
      }),
    ).toBe('&lt;a href=&quot;x&quot;&gt;Olá &amp; &#39;tchau&#39;&lt;/a&gt;');
  });

  it('escapa não-ASCII com nomes ou números', () => {
    expect(encodeHtml('ação €', { scope: 'nao-ascii', style: 'nome' })).toBe(
      'a&ccedil;&atilde;o &euro;',
    );
    expect(encodeHtml('é😀', { scope: 'nao-ascii', style: 'decimal' })).toBe(
      '&#233;&#128512;',
    );
    expect(encodeHtml('é<', { scope: 'nao-ascii', style: 'hex' })).toBe(
      '&#xE9;&#x3C;',
    );
    expect(encodeHtml('a-b', { scope: 'tudo', style: 'decimal' })).toBe(
      'a&#45;b',
    );
  });
});

describe('decodeHtml', () => {
  it('desescapa nomeadas e numéricas', () => {
    expect(decodeHtml('&lt;p&gt;Caf&eacute; &amp; p&#227;o &#x1F600;')).toBe(
      '<p>Café & pão 😀',
    );
    expect(decodeHtml('&naoexiste; &amp')).toBe('&naoexiste; &amp');
    expect(decodeHtml('&#0;')).toBe('�');
  });

  it('a tabela Latin-1 está alinhada', () => {
    expect(NAMED.nbsp).toBe(160);
    expect(NAMED.Agrave).toBe(192);
    expect(NAMED.yuml).toBe(255);
  });

  it('ida e volta', () => {
    const text = 'Seção 3 — “aspas” & <tags> ½ ©';
    for (const style of ['nome', 'decimal', 'hex'] as const) {
      expect(decodeHtml(encodeHtml(text, { scope: 'tudo', style }))).toBe(text);
    }
  });

  it('extrai o texto de um HTML', () => {
    expect(
      stripTags(
        '<p>Oi <b>você</b></p><script>alert(1)</script><p>tchau&nbsp;!</p>',
      ),
    ).toBe('Oi você\ntchau !');
  });
});
