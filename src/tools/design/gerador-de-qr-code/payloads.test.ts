import { describe, expect, it } from 'vitest';
import {
  crc16,
  emailPayload,
  normalizePhone,
  normalizePixKey,
  phonePayload,
  pixPayload,
  pixText,
  validatePixKey,
  wifiPayload,
} from './payloads';

describe('crc16', () => {
  it('bate com o valor de referência do CRC-16/CCITT-FALSE', () => {
    expect(crc16('123456789')).toBe('29B1');
  });
});

describe('pixPayload', () => {
  it('reproduz o exemplo do manual do BR Code (chave aleatória, sem valor)', () => {
    expect(
      pixPayload({
        key: '123e4567-e12b-12d1-a456-426655440000',
        name: 'Fulano de Tal',
        city: 'BRASILIA',
      }),
    ).toBe(
      '00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D',
    );
  });

  it('inclui valor, txid e descrição e fecha com CRC válido', () => {
    const payload = pixPayload({
      key: '+5511912345678',
      name: 'Maria Conceição da Silva Pereira',
      city: 'São Paulo',
      amount: 10.5,
      txid: 'PEDIDO-123',
      description: 'Café',
    });
    expect(payload).toContain('540510.50');
    expect(payload).toContain('0509PEDIDO123');
    expect(payload).toContain('0204Cafe');
    expect(payload).toContain('5924Maria Conceicao da Silva6009');
    expect(payload).toContain('6009Sao Paulo');
    const body = payload.slice(0, -4);
    expect(body.endsWith('6304')).toBe(true);
    expect(payload.slice(-4)).toBe(crc16(body));
  });

  it('ignora valor zero', () => {
    expect(
      pixPayload({ key: 'a@b.com', name: 'A', city: 'B', amount: 0 }),
    ).not.toContain('5404');
  });
});

describe('chaves Pix', () => {
  it('normaliza e valida', () => {
    expect(normalizePixKey('123.456.789-09', 'cpf')).toBe('12345678909');
    expect(validatePixKey('12345678909', 'cpf')).toBeNull();
    expect(validatePixKey('123', 'cpf')).not.toBeNull();
    expect(normalizePixKey('(11) 91234-5678', 'telefone')).toBe(
      '+5511912345678',
    );
    expect(validatePixKey('+5511912345678', 'telefone')).toBeNull();
    expect(normalizePixKey('Ana@Exemplo.com ', 'email')).toBe(
      'ana@exemplo.com',
    );
    expect(validatePixKey('ana@exemplo', 'email')).not.toBeNull();
    expect(
      validatePixKey('123e4567-e12b-12d1-a456-426655440000', 'aleatoria'),
    ).toBeNull();
  });
  it('pixText tira acentos e símbolos', () => {
    expect(pixText('Açaí & Cia! ★', 25)).toBe('Acai & Cia');
  });
});

describe('outros conteúdos', () => {
  it('Wi-Fi escapa caracteres especiais', () => {
    expect(
      wifiPayload({
        ssid: 'Casa;5G',
        password: 'a"b\\c',
        security: 'WPA',
        hidden: true,
      }),
    ).toBe('WIFI:T:WPA;S:Casa\\;5G;P:a\\"b\\\\c;H:true;;');
    expect(
      wifiPayload({
        ssid: 'Livre',
        password: 'x',
        security: 'nopass',
        hidden: false,
      }),
    ).toBe('WIFI:T:nopass;S:Livre;;');
  });
  it('e-mail usa mailto com espaços em %20', () => {
    expect(
      emailPayload({ to: 'a@b.com', subject: 'Olá mundo', body: '' }),
    ).toBe('mailto:a@b.com?subject=Ol%C3%A1%20mundo');
    expect(emailPayload({ to: 'a@b.com', subject: '', body: '' })).toBe(
      'mailto:a@b.com',
    );
  });
  it('telefone vira E.164', () => {
    expect(normalizePhone('11 3333-4444')).toBe('+551133334444');
    expect(normalizePhone('+1 (555) 010-9999')).toBe('+15550109999');
    expect(phonePayload('(21) 98888-7777')).toBe('tel:+5521988887777');
  });
});
