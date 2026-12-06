import { describe, expect, it } from 'vitest';
import { digest, encodeHash, hmac } from './lib';
import { md5 } from './md5';

const utf8 = (s: string) => new TextEncoder().encode(s);
const hex = (b: Uint8Array) => encodeHash(b, 'hex');

describe('md5', () => {
  it.each([
    ['', 'd41d8cd98f00b204e9800998ecf8427e'],
    ['a', '0cc175b9c0f1b6a831c399e269772661'],
    ['abc', '900150983cd24fb0d6963f7d28e17f72'],
    ['message digest', 'f96b697d7cb7938d525a2f31aaf161d0'],
    ['abcdefghijklmnopqrstuvwxyz', 'c3fcd3d76192e4007dfb496cca67e13b'],
    [
      'The quick brown fox jumps over the lazy dog',
      '9e107d9d372bb6826bd81d3542a419d6',
    ],
    ['1234567890'.repeat(8), '57edf4a22be3c955ac49da2e2107b67a'],
  ])('md5(%j)', (input, expected) => {
    expect(hex(md5(utf8(input)))).toBe(expected);
  });

  it('funciona com blocos de 56 a 64 bytes', () => {
    expect(hex(md5(utf8('a'.repeat(56))))).toBe(
      '3b0c8ac703f828b04c6c197006d17218',
    );
    expect(hex(md5(utf8('a'.repeat(64))))).toBe(
      '014842d480b571495a4a0363793f7367',
    );
  });
});

describe('SHA e HMAC', () => {
  it('calcula SHA-256 e SHA-1', async () => {
    expect(hex(await digest('SHA-256', utf8('abc')))).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
    expect(hex(await digest('SHA-1', utf8('abc')))).toBe(
      'a9993e364706816aba3e25717850c26c9cd0d89d',
    );
  });

  it('calcula HMAC (RFC 2202 e 4231)', async () => {
    const key = utf8('key');
    const msg = utf8('The quick brown fox jumps over the lazy dog');
    expect(hex(await hmac('MD5', key, msg))).toBe(
      '80070713463e7749b90c2dc24911e275',
    );
    expect(hex(await hmac('SHA-256', key, msg))).toBe(
      'f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8',
    );
    // Chave maior que o bloco é resumida antes.
    const long = new Uint8Array(131).fill(0xaa);
    expect(
      hex(
        await hmac(
          'SHA-256',
          long,
          utf8('Test Using Larger Than Block-Size Key - Hash Key First'),
        ),
      ),
    ).toBe('60e431591ee0b67f0d8a26aacbf5b77f8e0bc6213728c5140546040f0ee37f54');
  });

  it('codifica em hex maiúsculo e base64', () => {
    const b = new Uint8Array([0xde, 0xad, 0xbe, 0xef]);
    expect(encodeHash(b, 'HEX')).toBe('DEADBEEF');
    expect(encodeHash(b, 'base64')).toBe('3q2+7w==');
  });
});
