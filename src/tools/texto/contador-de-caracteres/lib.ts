import { graphemeCount, utf8Bytes, words } from '../_shared/text';

export interface CharStats {
  characters: number;
  noSpaces: number;
  letters: number;
  digits: number;
  spaces: number;
  punctuation: number;
  emoji: number;
  lines: number;
  words: number;
  bytes: number;
}

const count = (text: string, re: RegExp) => text.match(re)?.length ?? 0;

export function charStats(text: string): CharStats {
  return {
    characters: graphemeCount(text),
    noSpaces: graphemeCount(text.replace(/\s/g, '')),
    letters: count(text.normalize('NFC'), /\p{L}/gu),
    digits: count(text, /\p{Nd}/gu),
    spaces: count(text, /\s/g),
    punctuation: count(text, /\p{P}/gu),
    emoji: count(text, /\p{Extended_Pictographic}/gu),
    lines: text === '' ? 0 : text.split(/\r?\n/).length,
    words: words(text).length,
    bytes: utf8Bytes(text),
  };
}

const GSM_BASIC =
  '@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&\'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà';
const GSM_EXTENDED = '^{}\\[~]|€\f';

export interface SmsInfo {
  encoding: 'GSM-7' | 'UCS-2';
  /** Unidades usadas (caracteres do GSM estendido contam 2). */
  units: number;
  parts: number;
  /** Limite de uma mensagem única. */
  single: number;
  /** Limite por parte quando a mensagem é dividida. */
  perPart: number;
  /** Caracteres que obrigam a usar UCS-2 (acentos como á, ã, ç, emoji…). */
  offending: string[];
}

/** Calcula codificação e quantidade de partes de um SMS. */
export function smsInfo(text: string): SmsInfo {
  let gsmUnits = 0;
  const offending = new Set<string>();
  for (const ch of text) {
    if (GSM_BASIC.includes(ch)) gsmUnits += 1;
    else if (GSM_EXTENDED.includes(ch)) gsmUnits += 2;
    else offending.add(ch);
  }
  if (offending.size === 0) {
    const parts =
      gsmUnits === 0 ? 0 : gsmUnits <= 160 ? 1 : Math.ceil(gsmUnits / 153);
    return {
      encoding: 'GSM-7',
      units: gsmUnits,
      parts,
      single: 160,
      perPart: 153,
      offending: [],
    };
  }
  const units = text.length; // unidades UTF-16
  const parts = units <= 70 ? 1 : Math.ceil(units / 67);
  return {
    encoding: 'UCS-2',
    units,
    parts,
    single: 70,
    perPart: 67,
    offending: [...offending],
  };
}

export interface Limit {
  id: string;
  name: string;
  max: number;
  /** Faixa recomendada (abaixo disso fica curto demais). */
  min?: number;
  note?: string;
}

export const LIMITS: Limit[] = [
  {
    id: 'seo-title',
    name: 'Título SEO',
    max: 60,
    min: 30,
    note: 'Google corta perto de 60 caracteres.',
  },
  {
    id: 'meta',
    name: 'Meta description',
    max: 155,
    min: 70,
    note: 'Entre 70 e 155 costuma aparecer inteira.',
  },
  { id: 'x', name: 'Post no X', max: 280, note: 'Links contam como 23 no X.' },
  { id: 'bluesky', name: 'Post no Bluesky', max: 300 },
  { id: 'threads', name: 'Post no Threads', max: 500 },
  { id: 'insta-bio', name: 'Bio do Instagram', max: 150 },
  {
    id: 'insta',
    name: 'Legenda do Instagram',
    max: 2200,
    note: 'Só ~125 aparecem antes do “mais”.',
  },
  { id: 'linkedin', name: 'Post no LinkedIn', max: 3000 },
  { id: 'yt-title', name: 'Título do YouTube', max: 100 },
  { id: 'yt-desc', name: 'Descrição do YouTube', max: 5000 },
];

export type LimitStatus = 'vazio' | 'curto' | 'ok' | 'perto' | 'excedido';

export function limitStatus(
  length: number,
  limit: Pick<Limit, 'max' | 'min'>,
): LimitStatus {
  if (length === 0) return 'vazio';
  if (length > limit.max) return 'excedido';
  if (limit.min && length < limit.min) return 'curto';
  if (length >= limit.max * 0.9) return 'perto';
  return 'ok';
}
