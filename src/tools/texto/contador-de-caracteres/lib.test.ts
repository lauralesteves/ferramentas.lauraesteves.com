import { describe, expect, it } from 'vitest';
import { charStats, limitStatus, smsInfo } from './lib';

describe('charStats', () => {
  it('conta tipos de caractere', () => {
    const s = charStats('Olá, mundo 2024!\nSó 👍🏽');
    expect(s.characters).toBe(21);
    expect(s.letters).toBe(10);
    expect(s.digits).toBe(4);
    expect(s.spaces).toBe(4);
    expect(s.punctuation).toBe(2);
    expect(s.emoji).toBe(1);
    expect(s.lines).toBe(2);
    expect(s.words).toBe(4);
    expect(s.bytes).toBeGreaterThan(s.characters);
  });

  it('texto vazio zera tudo', () => {
    expect(charStats('').lines).toBe(0);
    expect(charStats('').characters).toBe(0);
  });
});

describe('smsInfo', () => {
  it('usa GSM-7 para texto sem acentos fora do padrão', () => {
    const info = smsInfo('Oi, tudo bem? É hoje.');
    expect(info.encoding).toBe('GSM-7');
    expect(info.parts).toBe(1);
  });

  it('caracteres estendidos contam dois', () => {
    expect(smsInfo('€5').units).toBe(3);
  });

  it('divide em partes de 153', () => {
    expect(smsInfo('a'.repeat(160)).parts).toBe(1);
    expect(smsInfo('a'.repeat(161)).parts).toBe(2);
    expect(smsInfo('a'.repeat(307)).parts).toBe(3);
  });

  it('acentos como ã e ç forçam UCS-2 (70 por SMS)', () => {
    const info = smsInfo('Promoção');
    expect(info.encoding).toBe('UCS-2');
    expect(info.offending).toEqual(['ç', 'ã']);
    expect(smsInfo('ç'.repeat(71)).parts).toBe(2);
  });
});

describe('limitStatus', () => {
  it('classifica', () => {
    const meta = { max: 155, min: 70 };
    expect(limitStatus(0, meta)).toBe('vazio');
    expect(limitStatus(50, meta)).toBe('curto');
    expect(limitStatus(100, meta)).toBe('ok');
    expect(limitStatus(150, meta)).toBe('perto');
    expect(limitStatus(156, meta)).toBe('excedido');
  });
});
