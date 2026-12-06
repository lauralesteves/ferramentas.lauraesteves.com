/** Valor em reais por extenso, em português do Brasil. */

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
  'dez',
  'onze',
  'doze',
  'treze',
  'quatorze',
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

function upTo999(n: number): string {
  if (n === 0) return '';
  if (n === 100) return 'cem';
  const h = Math.floor(n / 100);
  const rest = n % 100;
  const parts: string[] = [];
  if (h) parts.push(HUNDREDS[h]);
  if (rest) {
    if (rest < 20) parts.push(UNITS[rest]);
    else {
      const t = Math.floor(rest / 10);
      const u = rest % 10;
      parts.push(u ? `${TENS[t]} e ${UNITS[u]}` : TENS[t]);
    }
  }
  return parts.join(' e ');
}

const SCALES: [string, string][] = [
  ['', ''],
  ['mil', 'mil'],
  ['milhão', 'milhões'],
  ['bilhão', 'bilhões'],
];

function integerWords(n: number): string {
  if (n === 0) return 'zero';
  const groups: number[] = [];
  let x = n;
  while (x > 0) {
    groups.push(x % 1000);
    x = Math.floor(x / 1000);
  }
  const parts: { text: string; value: number }[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    const g = groups[i];
    if (!g) continue;
    let text: string;
    if (i === 0) text = upTo999(g);
    else if (i === 1) text = g === 1 ? 'mil' : `${upTo999(g)} mil`;
    else text = `${upTo999(g)} ${g === 1 ? SCALES[i][0] : SCALES[i][1]}`;
    parts.push({ text, value: g });
  }
  // "e" antes do último grupo quando ele é < 100 ou centena redonda
  return parts.reduce((acc, p, idx) => {
    if (idx === 0) return p.text;
    const last = idx === parts.length - 1;
    const useE = last && (p.value < 100 || p.value % 100 === 0);
    return `${acc}${useE ? ' e ' : ', '}${p.text}`;
  }, '');
}

export function reaisPorExtenso(value: number): string {
  if (!Number.isFinite(value) || value < 0) return '';
  const cents = Math.round(value * 100);
  const int = Math.floor(cents / 100);
  const c = cents % 100;
  const parts: string[] = [];
  if (int > 0) {
    const words = integerWords(int);
    const exactMillions = int >= 1_000_000 && int % 1_000_000 === 0;
    parts.push(
      `${words}${exactMillions ? ' de' : ''} ${int === 1 ? 'real' : 'reais'}`,
    );
  }
  if (c > 0) parts.push(`${upTo999(c)} ${c === 1 ? 'centavo' : 'centavos'}`);
  if (!parts.length) return 'zero real';
  return parts.join(' e ');
}
