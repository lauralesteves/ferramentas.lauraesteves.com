/** Montagem do conteúdo dos QR codes (Wi-Fi, e-mail, telefone e Pix). */

// ---------------------------------------------------------------- Wi-Fi

export type WifiSecurity = 'WPA' | 'WEP' | 'nopass';

/** Escapa \ ; , : " conforme o formato WIFI: usado pelos celulares. */
const wifiEscape = (value: string) => value.replace(/([\\;,:"])/g, '\\$1');

export function wifiPayload(input: {
  ssid: string;
  password: string;
  security: WifiSecurity;
  hidden: boolean;
}): string {
  const parts = [`T:${input.security}`, `S:${wifiEscape(input.ssid)}`];
  if (input.security !== 'nopass')
    parts.push(`P:${wifiEscape(input.password)}`);
  if (input.hidden) parts.push('H:true');
  return `WIFI:${parts.join(';')};;`;
}

// ---------------------------------------------------------------- E-mail

export function emailPayload(input: {
  to: string;
  subject: string;
  body: string;
}): string {
  const params = new URLSearchParams();
  if (input.subject) params.set('subject', input.subject);
  if (input.body) params.set('body', input.body);
  // URLSearchParams troca espaço por "+", que clientes de e-mail não entendem.
  const query = params.toString().replace(/\+/g, '%20');
  return `mailto:${input.to.trim()}${query ? `?${query}` : ''}`;
}

// ---------------------------------------------------------------- Telefone

/** Normaliza para E.164; números brasileiros de 10 ou 11 dígitos ganham +55. */
export function normalizePhone(input: string): string {
  const trimmed = input.trim();
  const digits = trimmed.replace(/\D/g, '');
  if (digits === '') return '';
  if (trimmed.startsWith('+')) return `+${digits}`;
  if (digits.length === 10 || digits.length === 11) return `+55${digits}`;
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith('55'))
    return `+${digits}`;
  return digits;
}

export const phonePayload = (phone: string) => `tel:${normalizePhone(phone)}`;

export function smsPayload(phone: string, message: string): string {
  const to = normalizePhone(phone);
  return message ? `SMSTO:${to}:${message}` : `SMSTO:${to}`;
}

// ---------------------------------------------------------------- Pix

/** CRC16-CCITT (polinômio 0x1021, valor inicial 0xFFFF), como pede o BR Code. */
export function crc16(payload: string): string {
  let crc = 0xffff;
  const bytes = new TextEncoder().encode(payload);
  for (const byte of bytes) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i += 1) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/** Campo EMV: ID (2 dígitos) + tamanho (2 dígitos) + valor. */
const field = (id: string, value: string) =>
  `${id}${String(value.length).padStart(2, '0')}${value}`;

/** Remove acentos e caracteres fora do conjunto aceito pelo BR Code. */
export function pixText(value: string, max: number): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9 .,\-/@&]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
    .trim();
}

export type PixKeyType = 'cpf' | 'cnpj' | 'telefone' | 'email' | 'aleatoria';

export const PIX_KEY_TYPES: { value: PixKeyType; label: string }[] = [
  { value: 'cpf', label: 'CPF' },
  { value: 'cnpj', label: 'CNPJ' },
  { value: 'telefone', label: 'Telefone' },
  { value: 'email', label: 'E-mail' },
  { value: 'aleatoria', label: 'Aleatória' },
];

/** Formata a chave no padrão do DICT (CPF/CNPJ só dígitos, telefone +55...). */
export function normalizePixKey(key: string, type: PixKeyType): string {
  const trimmed = key.trim();
  switch (type) {
    case 'cpf':
    case 'cnpj':
      return trimmed.replace(/\D/g, '');
    case 'telefone':
      return normalizePhone(trimmed);
    case 'email':
      return trimmed.toLowerCase();
    case 'aleatoria':
      return trimmed.toLowerCase();
  }
}

/** Valida a chave Pix já normalizada. Retorna a mensagem de erro ou null. */
export function validatePixKey(key: string, type: PixKeyType): string | null {
  if (key === '') return 'Informe a chave Pix.';
  switch (type) {
    case 'cpf':
      return key.length === 11 ? null : 'O CPF precisa ter 11 dígitos.';
    case 'cnpj':
      return key.length === 14 ? null : 'O CNPJ precisa ter 14 dígitos.';
    case 'telefone':
      return /^\+55\d{10,11}$/.test(key)
        ? null
        : 'Use DDD + número, por exemplo (11) 91234-5678.';
    case 'email':
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(key) && key.length <= 77
        ? null
        : 'E-mail inválido.';
    case 'aleatoria':
      return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(
        key,
      )
        ? null
        : 'A chave aleatória tem o formato 123e4567-e89b-12d3-a456-426614174000.';
  }
}

export interface PixInput {
  key: string;
  name: string;
  city: string;
  /** Valor em reais. 0, NaN ou vazio = a pessoa digita o valor no app. */
  amount?: number;
  txid?: string;
  description?: string;
}

/** Monta o BR Code estático (payload "copia e cola" do Pix). */
export function pixPayload(input: PixInput): string {
  const description = pixText(input.description ?? '', 50);
  const account =
    field('00', 'br.gov.bcb.pix') +
    field('01', input.key) +
    (description ? field('02', description) : '');
  const txid = (input.txid ?? '').replace(/[^A-Za-z0-9]/g, '').slice(0, 25);
  const amount =
    input.amount && Number.isFinite(input.amount) && input.amount > 0
      ? field('54', input.amount.toFixed(2))
      : '';

  const withoutCrc =
    field('00', '01') +
    field('26', account) +
    field('52', '0000') +
    field('53', '986') +
    amount +
    field('58', 'BR') +
    field('59', pixText(input.name, 25) || 'N') +
    field('60', pixText(input.city, 15) || 'BRASIL') +
    field('62', field('05', txid || '***')) +
    '6304';

  return withoutCrc + crc16(withoutCrc);
}
