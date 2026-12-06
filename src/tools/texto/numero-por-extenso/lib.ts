/**
 * Números por extenso em português do Brasil: cardinais (com decimais),
 * valores em reais e ordinais.
 */

export type Gender = 'm' | 'f';

const UNITS = [
  '',
  'um',
  'dois',
  'três',
  'quatro',
  'cinco',
  'seis',
  'sete',
  'oito',
  'nove',
];
const TEENS = [
  'dez',
  'onze',
  'doze',
  'treze',
  'catorze',
  'quinze',
  'dezesseis',
  'dezessete',
  'dezoito',
  'dezenove',
];
const TENS = [
  '',
  '',
  'vinte',
  'trinta',
  'quarenta',
  'cinquenta',
  'sessenta',
  'setenta',
  'oitenta',
  'noventa',
];
const HUNDREDS = [
  '',
  'cento',
  'duzentos',
  'trezentos',
  'quatrocentos',
  'quinhentos',
  'seiscentos',
  'setecentos',
  'oitocentos',
  'novecentos',
];

/** [singular, plural] de cada classe a partir do milhão. */
const SCALES: [string, string][] = [
  ['', ''],
  ['mil', 'mil'],
  ['milhão', 'milhões'],
  ['bilhão', 'bilhões'],
  ['trilhão', 'trilhões'],
  ['quatrilhão', 'quatrilhões'],
  ['quintilhão', 'quintilhões'],
  ['sextilhão', 'sextilhões'],
  ['septilhão', 'septilhões'],
  ['octilhão', 'octilhões'],
  ['nonilhão', 'nonilhões'],
  ['decilhão', 'decilhões'],
];

/** Maior quantidade de dígitos inteiros aceita (até decilhões). */
export const MAX_INT_DIGITS = SCALES.length * 3;
export const MAX_DECIMALS = 9;

function feminine(word: string): string {
  if (word === 'um') return 'uma';
  if (word === 'dois') return 'duas';
  return word.replace(/entos$/, 'entas');
}

/** 0 a 999 por extenso. Zero vira string vazia. */
export function groupToWords(n: number, gender: Gender = 'm'): string {
  if (n === 100) return 'cem';
  const h = Math.floor(n / 100);
  const rest = n % 100;
  const t = Math.floor(rest / 10);
  const u = rest % 10;
  const parts: string[] = [];
  if (h) parts.push(HUNDREDS[h]);
  if (rest >= 10 && rest < 20) parts.push(TEENS[rest - 10]);
  else {
    if (t) parts.push(TENS[t]);
    if (u) parts.push(UNITS[u]);
  }
  const words = gender === 'f' ? parts.map(feminine) : parts;
  return words.join(' e ');
}

/** Divide uma string de dígitos em classes de 3, da menor para a maior. */
function groupsOf(digits: string): number[] {
  const clean = digits.replace(/^0+/, '') || '0';
  const groups: number[] = [];
  for (let end = clean.length; end > 0; end -= 3) {
    groups.push(Number(clean.slice(Math.max(0, end - 3), end)));
  }
  return groups;
}

/** Inteiro (como string de dígitos) por extenso. */
export function integerToWords(digits: string, gender: Gender = 'm'): string {
  const groups = groupsOf(digits);
  if (groups.length > SCALES.length)
    throw new RangeError('Número grande demais');
  if (groups.every((g) => g === 0)) return 'zero';

  const parts: { text: string; value: number }[] = [];
  for (let idx = groups.length - 1; idx >= 0; idx -= 1) {
    const value = groups[idx];
    if (!value) continue;
    // Só unidades e milhares concordam em gênero ("duas mil", mas "dois milhões").
    const g = idx <= 1 ? gender : 'm';
    let text: string;
    if (idx === 0) text = groupToWords(value, g);
    else if (idx === 1)
      text = value === 1 ? 'mil' : `${groupToWords(value, g)} mil`;
    else text = `${groupToWords(value, g)} ${SCALES[idx][value === 1 ? 0 : 1]}`;
    parts.push({ text, value });
  }

  // "e" antes da última classe quando ela é menor que 100 ou centena redonda.
  let out = parts[0].text;
  for (let i = 1; i < parts.length; i += 1) {
    const isLast = i === parts.length - 1;
    const { value, text } = parts[i];
    const joinWithE = isLast && (value < 100 || value % 100 === 0);
    out += joinWithE ? ` e ${text}` : ` ${text}`;
  }
  return out;
}

export interface ParsedNumber {
  negative: boolean;
  int: string;
  frac: string;
}

/**
 * Lê números em formato brasileiro ("1.234.567,89") e também "1234.5".
 * Retorna null se não for um número.
 */
export function parseInput(input: string): ParsedNumber | null {
  let s = input.trim().replace(/\s/g, '').replace(/^R\$/i, '');
  if (s === '') return null;
  let negative = false;
  if (/^[-−]/.test(s)) {
    negative = true;
    s = s.slice(1);
  } else if (s.startsWith('+')) s = s.slice(1);

  let int: string;
  let frac = '';
  if (s.includes(',')) {
    if ((s.match(/,/g) ?? []).length > 1) return null;
    [int, frac] = s.split(',');
    if (int.includes('.')) {
      if (!/^\d{1,3}(\.\d{3})+$/.test(int)) return null;
      int = int.replace(/\./g, '');
    }
  } else {
    const dots = (s.match(/\./g) ?? []).length;
    if (dots > 1 || /^\d{1,3}\.\d{3}$/.test(s)) {
      if (!/^\d{1,3}(\.\d{3})+$/.test(s)) return null;
      int = s.replace(/\./g, '');
    } else if (dots === 1) {
      [int, frac] = s.split('.');
    } else int = s;
  }
  if (int === '') int = '0';
  if (!/^\d+$/.test(int) || !/^\d*$/.test(frac)) return null;
  return { negative, int: int.replace(/^0+(?=\d)/, ''), frac };
}

const FRACTION_NAMES: [string, string][] = [
  ['décimo', 'décimos'],
  ['centésimo', 'centésimos'],
  ['milésimo', 'milésimos'],
  ['décimo de milésimo', 'décimos de milésimo'],
  ['centésimo de milésimo', 'centésimos de milésimo'],
  ['milionésimo', 'milionésimos'],
  ['décimo de milionésimo', 'décimos de milionésimo'],
  ['centésimo de milionésimo', 'centésimos de milionésimo'],
  ['bilionésimo', 'bilionésimos'],
];

export type DecimalStyle = 'virgula' | 'fracao';

export interface CardinalOptions {
  gender?: Gender;
  decimalStyle?: DecimalStyle;
}

export type Result = { ok: true; text: string } | { ok: false; error: string };

function check(parsed: ParsedNumber | null): string | null {
  if (!parsed) return 'Digite um número válido, como 1.234,56.';
  if (parsed.int.length > MAX_INT_DIGITS)
    return `Use no máximo ${MAX_INT_DIGITS} dígitos na parte inteira (até decilhões).`;
  return null;
}

/** Número (com ou sem decimais) por extenso. */
export function numberToWords(
  input: string,
  options: CardinalOptions = {},
): Result {
  const { gender = 'm', decimalStyle = 'virgula' } = options;
  const parsed = parseInput(input);
  const error = check(parsed);
  if (error || !parsed) return { ok: false, error: error ?? '' };
  const frac = parsed.frac.replace(/0+$/, '');
  if (frac.length > MAX_DECIMALS)
    return {
      ok: false,
      error: `Use no máximo ${MAX_DECIMALS} casas decimais.`,
    };

  const intWords = integerToWords(parsed.int, gender);
  let text = intWords;
  if (frac) {
    if (decimalStyle === 'virgula') {
      const zeros = frac.match(/^0*/)?.[0].length ?? 0;
      const rest = frac.slice(zeros);
      const spoken = [...Array(zeros).fill('zero'), integerToWords(rest)];
      text = `${intWords} vírgula ${spoken.join(' ')}`;
    } else {
      const fracValue = Number(frac);
      const [singular, plural] = FRACTION_NAMES[frac.length - 1];
      const fracText = `${integerToWords(frac)} ${fracValue === 1 ? singular : plural}`;
      if (/^0*$/.test(parsed.int)) text = fracText;
      else {
        const inteiros = parsed.int === '1' ? 'inteiro' : 'inteiros';
        text = `${intWords} ${inteiros} e ${fracText}`;
      }
    }
  }
  const isZero = /^0*$/.test(parsed.int) && !frac;
  return {
    ok: true,
    text: parsed.negative && !isZero ? `menos ${text}` : text,
  };
}

/** Arredonda a parte decimal para centavos, propagando o "vai um". */
function toCents(parsed: ParsedNumber): { int: string; cents: number } {
  const padded = `${parsed.frac}000`;
  let cents = Number(padded.slice(0, 2));
  let int = BigInt(parsed.int);
  if (Number(padded[2]) >= 5) cents += 1;
  if (cents === 100) {
    cents = 0;
    int += 1n;
  }
  return { int: int.toString(), cents };
}

/** Valor em reais por extenso: "um real e cinquenta centavos". */
export function currencyToWords(input: string): Result {
  const parsed = parseInput(input);
  const error = check(parsed);
  if (error || !parsed) return { ok: false, error: error ?? '' };
  const { int, cents } = toCents(parsed);
  if (int.length > MAX_INT_DIGITS)
    return { ok: false, error: 'Valor grande demais.' };

  const parts: string[] = [];
  if (int !== '0') {
    const groups = groupsOf(int);
    // "um milhão de reais", mas "um milhão e quinhentos mil reais".
    const de =
      groups.length > 2 && groups[0] === 0 && groups[1] === 0 ? 'de ' : '';
    parts.push(`${integerToWords(int)} ${de}${int === '1' ? 'real' : 'reais'}`);
  }
  if (cents)
    parts.push(
      `${integerToWords(String(cents))} ${cents === 1 ? 'centavo' : 'centavos'}`,
    );
  if (!parts.length) return { ok: true, text: 'zero real' };
  const text = parts.join(' e ');
  return { ok: true, text: parsed.negative ? `menos ${text}` : text };
}

const ORD_UNITS = [
  '',
  'primeiro',
  'segundo',
  'terceiro',
  'quarto',
  'quinto',
  'sexto',
  'sétimo',
  'oitavo',
  'nono',
];
const ORD_TENS = [
  '',
  'décimo',
  'vigésimo',
  'trigésimo',
  'quadragésimo',
  'quinquagésimo',
  'sexagésimo',
  'septuagésimo',
  'octogésimo',
  'nonagésimo',
];
const ORD_HUNDREDS = [
  '',
  'centésimo',
  'ducentésimo',
  'trecentésimo',
  'quadringentésimo',
  'quingentésimo',
  'sexcentésimo',
  'septingentésimo',
  'octingentésimo',
  'nongentésimo',
];

export const MAX_ORDINAL = 999_999;

function ordinalGroup(n: number): string[] {
  const h = Math.floor(n / 100);
  const t = Math.floor((n % 100) / 10);
  const u = n % 10;
  return [ORD_HUNDREDS[h], ORD_TENS[t], ORD_UNITS[u]].filter(Boolean);
}

/** Ordinal por extenso (1 a 999.999): "centésimo vigésimo terceiro". */
export function ordinalToWords(input: string, gender: Gender = 'm'): Result {
  const parsed = parseInput(input);
  if (!parsed || parsed.negative || /[1-9]/.test(parsed.frac))
    return { ok: false, error: 'Ordinais pedem um número inteiro positivo.' };
  const n = Number(parsed.int);
  if (n < 1 || n > MAX_ORDINAL)
    return { ok: false, error: 'Ordinais vão de 1 a 999.999.' };
  const thousands = Math.floor(n / 1000);
  const rest = n % 1000;
  const words: string[] = [];
  if (thousands) {
    if (thousands > 1) words.push(integerToWords(String(thousands), gender));
    words.push('milésimo');
  }
  words.push(...ordinalGroup(rest));
  let text = words.join(' ');
  if (gender === 'f')
    text = text.replace(/(ésim|eir|und|uart|uint|ext|étim|itav|on)o\b/g, '$1a');
  return { ok: true, text };
}

/** Primeira letra maiúscula. */
export const capitalize = (text: string) =>
  text.charAt(0).toLocaleUpperCase('pt-BR') + text.slice(1);
