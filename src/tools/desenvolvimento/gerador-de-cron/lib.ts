/** Interpretação de expressões cron de 5 campos e cálculo das próximas execuções. */

export type FieldName = 'minute' | 'hour' | 'dom' | 'month' | 'dow';

export interface FieldSpec {
  name: FieldName;
  label: string;
  min: number;
  max: number;
  names?: string[];
}

export const FIELDS: FieldSpec[] = [
  { name: 'minute', label: 'Minuto', min: 0, max: 59 },
  { name: 'hour', label: 'Hora', min: 0, max: 23 },
  { name: 'dom', label: 'Dia do mês', min: 1, max: 31 },
  {
    name: 'month',
    label: 'Mês',
    min: 1,
    max: 12,
    names: [
      'JAN',
      'FEB',
      'MAR',
      'APR',
      'MAY',
      'JUN',
      'JUL',
      'AUG',
      'SEP',
      'OCT',
      'NOV',
      'DEC',
    ],
  },
  {
    name: 'dow',
    label: 'Dia da semana',
    min: 0,
    max: 6,
    names: ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'],
  },
];

export const MONTHS_PT = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
];
export const DAYS_PT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

export const MACROS: Record<string, string> = {
  '@yearly': '0 0 1 1 *',
  '@annually': '0 0 1 1 *',
  '@monthly': '0 0 1 * *',
  '@weekly': '0 0 * * 0',
  '@daily': '0 0 * * *',
  '@midnight': '0 0 * * *',
  '@hourly': '0 * * * *',
};

export class CronError extends Error {}

export interface ParsedField {
  values: Set<number>;
  /** Começa com * ou ?: conta como "sem restrição" na regra dia do mês OU dia da semana. */
  star: boolean;
}

export type ParsedCron = Record<FieldName, ParsedField>;

function parseValue(raw: string, spec: FieldSpec): number {
  const upper = raw.toUpperCase();
  const named = spec.names?.indexOf(upper) ?? -1;
  if (named >= 0) return named + spec.min;
  if (!/^\d+$/.test(raw))
    throw new CronError(`${spec.label}: "${raw}" não é um valor válido.`);
  let n = Number(raw);
  if (spec.name === 'dow' && n === 7) n = 0;
  if (n < spec.min || n > spec.max)
    throw new CronError(
      `${spec.label}: ${n} está fora do intervalo ${spec.min}–${spec.name === 'dow' ? 7 : spec.max}.`,
    );
  return n;
}

export function parseField(text: string, spec: FieldSpec): ParsedField {
  if (!text) throw new CronError(`${spec.label}: campo vazio.`);
  const values = new Set<number>();
  for (const part of text.split(',')) {
    if (!part) throw new CronError(`${spec.label}: vírgula sobrando.`);
    const [range, stepText, extra] = part.split('/');
    if (extra !== undefined)
      throw new CronError(`${spec.label}: mais de uma "/" em "${part}".`);
    let step = 1;
    if (stepText !== undefined) {
      if (!/^\d+$/.test(stepText) || Number(stepText) === 0)
        throw new CronError(
          `${spec.label}: o passo depois da "/" precisa ser um número maior que zero.`,
        );
      step = Number(stepText);
    }
    let lo: number;
    let hi: number;
    if (range === '*' || range === '?') {
      if (range === '?' && spec.name !== 'dom' && spec.name !== 'dow')
        throw new CronError(
          `${spec.label}: "?" só vale para dia do mês ou da semana.`,
        );
      lo = spec.min;
      hi = spec.max;
    } else if (range.includes('-')) {
      const [a, b] = range.split('-');
      lo = parseValue(a, spec);
      hi = parseValue(b, spec);
      // 5-7 em dia da semana: sexta a domingo.
      if (spec.name === 'dow' && b === '7') hi = 7;
      if (lo > hi)
        throw new CronError(`${spec.label}: intervalo invertido "${range}".`);
    } else {
      lo = parseValue(range, spec);
      hi = stepText !== undefined ? spec.max : lo;
    }
    for (let v = lo; v <= hi; v += step)
      values.add(spec.name === 'dow' ? v % 7 : v);
  }
  return { values, star: text.startsWith('*') || text.startsWith('?') };
}

/** Expande macros e normaliza espaços. */
export function normalizeCron(expr: string): string {
  const clean = expr.trim().replace(/\s+/g, ' ');
  return MACROS[clean.toLowerCase()] ?? clean;
}

export function parseCron(expr: string): ParsedCron {
  const clean = normalizeCron(expr);
  if (!clean) throw new CronError('Digite uma expressão cron.');
  if (clean.startsWith('@'))
    throw new CronError(
      `Atalho desconhecido "${clean}". Use @hourly, @daily, @weekly, @monthly ou @yearly.`,
    );
  const parts = clean.split(' ');
  if (parts.length !== 5)
    throw new CronError(
      parts.length === 6
        ? 'São 6 campos: este gerador usa o cron clássico de 5 (sem segundos).'
        : `Uma expressão cron tem 5 campos (minuto hora dia mês dia-da-semana); esta tem ${parts.length}.`,
    );
  const out = {} as ParsedCron;
  FIELDS.forEach((spec, i) => {
    out[spec.name] = parseField(parts[i], spec);
  });
  return out;
}

interface Clock {
  year: (d: Date) => number;
  month: (d: Date) => number;
  date: (d: Date) => number;
  day: (d: Date) => number;
  hours: (d: Date) => number;
  minutes: (d: Date) => number;
  make: (y: number, mo: number, d: number, h: number, mi: number) => Date;
}

const LOCAL_CLOCK: Clock = {
  year: (d) => d.getFullYear(),
  month: (d) => d.getMonth(),
  date: (d) => d.getDate(),
  day: (d) => d.getDay(),
  hours: (d) => d.getHours(),
  minutes: (d) => d.getMinutes(),
  make: (y, mo, d, h, mi) => new Date(y, mo, d, h, mi),
};

const UTC_CLOCK: Clock = {
  year: (d) => d.getUTCFullYear(),
  month: (d) => d.getUTCMonth(),
  date: (d) => d.getUTCDate(),
  day: (d) => d.getUTCDay(),
  hours: (d) => d.getUTCHours(),
  minutes: (d) => d.getUTCMinutes(),
  make: (y, mo, d, h, mi) => new Date(Date.UTC(y, mo, d, h, mi)),
};

function dayMatches(cron: ParsedCron, date: Date, c: Clock): boolean {
  if (!cron.month.values.has(c.month(date) + 1)) return false;
  const dom = cron.dom.values.has(c.date(date));
  const dow = cron.dow.values.has(c.day(date));
  if (cron.dom.star && cron.dow.star) return true;
  if (cron.dom.star) return dow;
  if (cron.dow.star) return dom;
  return dom || dow; // ambos restritos: basta um (comportamento do cron clássico)
}

/** Próximas `count` execuções depois de `from` (no fuso local ou em UTC). */
export function nextRuns(
  cron: ParsedCron,
  from: Date,
  count: number,
  utc = false,
): Date[] {
  const c = utc ? UTC_CLOCK : LOCAL_CLOCK;
  const out: Date[] = [];
  const hours = [...cron.hour.values].sort((a, b) => a - b);
  const minutes = [...cron.minute.values].sort((a, b) => a - b);
  const start = from.getTime();
  const y = c.year(from);
  const mo = c.month(from);
  const d = c.date(from);
  // 28 anos cobrem qualquer combinação de dia da semana com 29 de fevereiro.
  for (let i = 0; i < 366 * 28 && out.length < count; i++) {
    const day = c.make(y, mo, d + i, 12, 0);
    if (!dayMatches(cron, day, c)) continue;
    const [yy, mm, dd] = [c.year(day), c.month(day), c.date(day)];
    for (const h of hours) {
      for (const m of minutes) {
        const run = c.make(yy, mm, dd, h, m);
        // Pula horários que não existem (início do horário de verão).
        if (c.hours(run) !== h || c.minutes(run) !== m) continue;
        if (run.getTime() <= start) continue;
        out.push(run);
        if (out.length >= count) return out;
      }
    }
  }
  return out;
}

export type BuilderMode =
  | 'todos'
  | 'cada'
  | 'lista'
  | 'intervalo'
  | 'personalizado';

export interface BuilderField {
  mode: BuilderMode;
  step: number;
  list: number[];
  from: number;
  to: number;
  custom: string;
}

/** Tenta representar o texto de um campo no construtor visual. */
export function fieldToBuilder(text: string, spec: FieldSpec): BuilderField {
  const base: BuilderField = {
    mode: 'personalizado',
    step: 5,
    list: [spec.min],
    from: spec.min,
    to: spec.max,
    custom: text,
  };
  if (text === '*' || text === '?') return { ...base, mode: 'todos' };
  let m = /^\*\/(\d+)$/.exec(text);
  if (m) return { ...base, mode: 'cada', step: Number(m[1]) };
  m = /^(\d+)-(\d+)$/.exec(text);
  if (m)
    return { ...base, mode: 'intervalo', from: Number(m[1]), to: Number(m[2]) };
  if (/^\d+(,\d+)*$/.test(text)) {
    const list = text
      .split(',')
      .map(Number)
      .map((n) => (spec.name === 'dow' && n === 7 ? 0 : n));
    if (list.every((n) => n >= spec.min && n <= spec.max))
      return {
        ...base,
        mode: 'lista',
        list: [...new Set(list)].sort((a, b) => a - b),
      };
  }
  return base;
}

export function builderToField(b: BuilderField): string {
  switch (b.mode) {
    case 'todos':
      return '*';
    case 'cada':
      return b.step <= 1 ? '*' : `*/${b.step}`;
    case 'intervalo':
      return b.from === b.to
        ? String(b.from)
        : `${Math.min(b.from, b.to)}-${Math.max(b.from, b.to)}`;
    case 'lista':
      return b.list.length ? [...b.list].sort((x, y) => x - y).join(',') : '*';
    default:
      return b.custom.trim() || '*';
  }
}

export const PRESETS: { label: string; expr: string }[] = [
  { label: 'A cada minuto', expr: '* * * * *' },
  { label: 'A cada 5 minutos', expr: '*/5 * * * *' },
  { label: 'A cada 15 minutos', expr: '*/15 * * * *' },
  { label: 'De hora em hora', expr: '0 * * * *' },
  { label: 'Todo dia à meia-noite', expr: '0 0 * * *' },
  { label: 'Todo dia às 8h', expr: '0 8 * * *' },
  { label: 'Dias úteis às 9h', expr: '0 9 * * 1-5' },
  { label: 'Domingo às 10h', expr: '0 10 * * 0' },
  { label: 'Dia 1 de cada mês', expr: '0 0 1 * *' },
  { label: 'Dia 5 e 20, às 12h', expr: '0 12 5,20 * *' },
  { label: 'Uma vez por ano', expr: '0 0 1 1 *' },
];
