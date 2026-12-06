import { describe, expect, it } from 'vitest';
import { buildQuery, decodeUrl, encodeUrl, parseUrl } from './lib';

describe('encodeUrl e decodeUrl', () => {
  it('codifica componentes e URLs inteiras', () => {
    expect(encodeUrl('São Paulo & cia/?', 'componente')).toBe(
      'S%C3%A3o%20Paulo%20%26%20cia%2F%3F',
    );
    expect(encodeUrl('https://x.com/a b?q=ç', 'url')).toBe(
      'https://x.com/a%20b?q=%C3%A7',
    );
    expect(encodeUrl('a b', 'componente', true)).toBe('a+b');
  });

  it('decodifica, com + opcional como espaço', () => {
    expect(decodeUrl('S%C3%A3o%20Paulo')).toBe('São Paulo');
    expect(decodeUrl('a+b', true)).toBe('a b');
    expect(decodeUrl('a+b')).toBe('a+b');
  });

  it('explica erros', () => {
    expect(() => decodeUrl('100%')).toThrow(/posição 4/);
    expect(() => decodeUrl('%C3')).toThrow(/UTF-8/);
  });
});

describe('parseUrl', () => {
  it('desmonta a URL e decodifica parâmetros', () => {
    const p = parseUrl(
      'https://user:senha@exemplo.com.br:8080/busca/caf%C3%A9?q=p%C3%A3o+de+queijo&tag=a&tag=b#topo',
    );
    expect(p).toMatchObject({
      protocol: 'https',
      username: 'user',
      host: 'exemplo.com.br',
      port: '8080',
      pathname: '/busca/café',
      hash: 'topo',
      params: [
        ['q', 'pão de queijo'],
        ['tag', 'a'],
        ['tag', 'b'],
      ],
    });
  });

  it('aceita domínio sem protocolo e recusa lixo', () => {
    expect(parseUrl('exemplo.com/?a=1')?.host).toBe('exemplo.com');
    expect(parseUrl('não é url')).toBeNull();
  });

  it('monta query string', () => {
    expect(
      buildQuery([
        ['q', 'a b'],
        ['', 'x'],
        ['é', '&'],
      ]),
    ).toBe('q=a%20b&%C3%A9=%26');
  });
});
