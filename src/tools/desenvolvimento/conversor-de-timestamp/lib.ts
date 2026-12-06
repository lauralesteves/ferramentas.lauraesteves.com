/** Conversões entre timestamp Unix e datas, com fusos horários IANA. */

export type Unit = 's' | 'ms' | 'us' | 'ns';
export type UnitChoice = 'auto' | Unit;

export const UNIT_LABEL: Record<Unit, string> = {
  s: 'segundos',
  ms: 'milissegundos',
  us: 'microssegundos',
  ns: 'nanossegundos',
};

const FACTOR: Record<Unit, number> = { s: 1000, ms: 1, us: 1e-3, ns: 1e-6 };

/** Pela quantidade de dígitos: 10 → s, 13 → ms, 16 → µs, 19 → ns. */
export function detectUnit(value: number): Unit {
  const abs = Math.abs(value);
  if (abs >= 1e17) return 'ns';
  if (abs >= 1e14) return 'us';
  if (abs >= 1e11) return 'ms';
  return 's';
}

export function parseTimestamp(
  input: string,
  choice: UnitChoice,
): { ms: number; unit: Unit } | null {
  const clean = input.trim().replace(/[\s_]/g, '');
  if (!/^-?\d+(\.\d+)?$/.test(clean)) return null;
  const value = Number(clean);
  const unit = choice === 'auto' ? detectUnit(value) : choice;
  const ms = value * FACTOR[unit];
  if (!Number.isFinite(ms) || Math.abs(ms) > 8.64e15) return null;
  return { ms, unit };
}

export const LOCAL = 'local';

const zoneOpt = (tz: string) => (tz === LOCAL ? undefined : tz);

/** Data e hora por extenso em pt-BR no fuso pedido. */
export function formatLong(date: Date, tz: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'full',
    timeStyle: 'medium',
    timeZone: zoneOpt(tz),
  }).format(date);
}

/** dd/mm/aaaa hh:mm:ss no fuso pedido. */
export function formatShort(date: Date, tz: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
    timeZone: zoneOpt(tz),
  }).format(date);
}

interface Fields {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

function fieldsIn(date: Date, tz: string): Fields {
  const parts = new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    hourCycle: 'h23',
    timeZone: zoneOpt(tz),
  }).formatToParts(date);
  const get = (type: string) =>
    Number(parts.find((p) => p.type === type)?.value ?? 0);
  return {
    year: get('year'),
    month: get('month'),
    day: get('day'),
    hour: get('hour'),
    minute: get('minute'),
    second: get('second'),
  };
}

/** Diferença do fuso para o UTC, em minutos, naquele instante. */
export function offsetMinutes(date: Date, tz: string): number {
  const f = fieldsIn(date, tz);
  const asUtc = Date.UTC(
    f.year,
    f.month - 1,
    f.day,
    f.hour,
    f.minute,
    f.second,
  );
  const whole = Math.floor(date.getTime() / 1000) * 1000;
  return Math.round((asUtc - whole) / 60000);
}

export function formatOffset(minutes: number): string {
  const sign = minutes < 0 ? '-' : '+';
  const abs = Math.abs(minutes);
  return `${sign}${String(Math.floor(abs / 60)).padStart(2, '0')}:${String(abs % 60).padStart(2, '0')}`;
}

/** ISO 8601 com o deslocamento do fuso (ou Z para UTC). */
export function isoInZone(date: Date, tz: string): string {
  if (tz === 'UTC') return date.toISOString();
  const off = offsetMinutes(date, tz);
  const shifted = new Date(date.getTime() + off * 60000);
  return shifted.toISOString().replace('Z', formatOffset(off));
}

/** Converte data/hora "de parede" num fuso para o instante em ms. */
export function zonedToEpoch(f: Fields, tz: string): number {
  const wall = Date.UTC(f.year, f.month - 1, f.day, f.hour, f.minute, f.second);
  let guess = wall;
  for (let i = 0; i < 3; i++) {
    const off = offsetMinutes(new Date(guess), tz);
    const next = wall - off * 60000;
    if (next === guess) break;
    guess = next;
  }
  return guess;
}

/** Lê "aaaa-mm-ddThh:mm[:ss]" (valor de input datetime-local). */
export function parseLocalInput(value: string): Fields | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/.exec(value);
  if (!m) return null;
  return {
    year: Number(m[1]),
    month: Number(m[2]),
    day: Number(m[3]),
    hour: Number(m[4]),
    minute: Number(m[5]),
    second: Number(m[6] ?? 0),
  };
}

/** Valor para um input datetime-local mostrando `date` no fuso. */
export function toLocalInput(date: Date, tz: string): string {
  const f = fieldsIn(date, tz);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${String(f.year).padStart(4, '0')}-${p(f.month)}-${p(f.day)}T${p(f.hour)}:${p(f.minute)}:${p(f.second)}`;
}

/** "há 3 dias", "em 2 horas", em pt-BR. */
export function relativeTime(ms: number, now: number): string {
  const rtf = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' });
  const diff = (ms - now) / 1000;
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 31536000],
    ['month', 2592000],
    ['week', 604800],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
    ['second', 1],
  ];
  for (const [unit, size] of units) {
    if (Math.abs(diff) >= size || unit === 'second')
      return rtf.format(Math.round(diff / size), unit);
  }
  return '';
}
