import { describe, expect, it } from 'vitest';
import { decodeJwt, humanDuration, jwtStatus } from './lib';

// Exemplo clássico do jwt.io.
const TOKEN =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';

describe('decodeJwt', () => {
  it('lê cabeçalho e payload', () => {
    const r = decodeJwt(`Bearer ${TOKEN}`);
    expect(r).toMatchObject({
      ok: true,
      header: { alg: 'HS256', typ: 'JWT' },
      payload: { sub: '1234567890', name: 'John Doe', iat: 1516239022 },
      signature: 'SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c',
    });
  });

  it('explica tokens inválidos', () => {
    expect(decodeJwt('abc')).toMatchObject({ ok: false, error: /3 partes/ });
    expect(decodeJwt('a.b.c.d.e')).toMatchObject({ ok: false, error: /JWE/ });
    expect(decodeJwt('e30.@@.x')).toMatchObject({
      ok: false,
      error: /Payload: Base64URL/,
    });
    expect(decodeJwt('YWJj.e30.x')).toMatchObject({
      ok: false,
      error: /Cabeçalho: o conteúdo decodificado não é JSON/,
    });
  });
});

describe('jwtStatus', () => {
  const now = 1_700_000_000_000;
  it('identifica expirado, ainda não válido e válido', () => {
    expect(jwtStatus({ exp: 1_600_000_000 }, now).kind).toBe('expired');
    expect(jwtStatus({ nbf: 1_800_000_000 }, now).kind).toBe('not-yet');
    expect(jwtStatus({ exp: 1_800_000_000 }, now)).toEqual({
      kind: 'valid',
      until: 1_800_000_000_000,
    });
    expect(jwtStatus('texto', now)).toEqual({
      kind: 'valid',
      until: undefined,
    });
  });

  it('descreve durações', () => {
    expect(humanDuration(90_061_000)).toBe('1 dia, 1 h e 1 min');
    expect(humanDuration(5_000)).toBe('5 s');
    expect(humanDuration(3_600_000)).toBe('1 h');
  });
});
