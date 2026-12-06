/** Helpers de tempo do bloco "dia a dia" (cronômetro, timer, cozinha). */

const pad = (value: number, size = 2) => String(value).padStart(size, '0');

/**
 * Formata milissegundos como relógio: `MM:SS,cc` ou `H:MM:SS,cc`.
 * Com `centis = false`, omite os centésimos e arredonda os segundos para cima
 * (útil para contagem regressiva: 0,4 s restantes ainda mostram 00:01).
 */
export function formatClock(ms: number, centis = true): string {
  const safe = Math.max(0, ms);
  const totalCentis = centis
    ? Math.floor(safe / 10)
    : Math.ceil(safe / 1000) * 100;
  const cs = totalCentis % 100;
  const totalSeconds = Math.floor(totalCentis / 100);
  const s = totalSeconds % 60;
  const m = Math.floor(totalSeconds / 60) % 60;
  const h = Math.floor(totalSeconds / 3600);
  const base = h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  return centis ? `${base},${pad(cs)}` : base;
}

/** Minutos em texto curto: "45 min", "2 h", "2 h 15 min", "1 dia 3 h". */
export function formatMinutes(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes < 0) return '—';
  const total = Math.round(minutes);
  if (total < 60) return `${total} min`;
  const days = Math.floor(total / 1440);
  const h = Math.floor((total % 1440) / 60);
  const m = total % 60;
  const parts: string[] = [];
  if (days > 0) parts.push(`${days} ${days === 1 ? 'dia' : 'dias'}`);
  if (h > 0) parts.push(`${h} h`);
  if (m > 0 && days === 0) parts.push(`${m} min`);
  return parts.join(' ');
}

/** "HH:MM" → minutos desde 0h. Retorna NaN se inválido. */
export function parseTimeOfDay(value: string): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return Number.NaN;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h > 23 || m > 59) return Number.NaN;
  return h * 60 + m;
}

/** Data → "HH:MM" (24 h). */
export const formatTimeOfDay = (date: Date): string =>
  `${pad(date.getHours())}:${pad(date.getMinutes())}`;

/** Diferença em dias de calendário entre duas datas (b − a). */
export function dayOffset(a: Date, b: Date): number {
  const da = new Date(a.getFullYear(), a.getMonth(), a.getDate()).getTime();
  const db = new Date(b.getFullYear(), b.getMonth(), b.getDate()).getTime();
  return Math.round((db - da) / 86_400_000);
}

/** "HH:MM" com indicação de dia relativo a `reference` ("hoje", "amanhã"...). */
export function formatWhen(date: Date, reference: Date): string {
  const offset = dayOffset(reference, date);
  const time = formatTimeOfDay(date);
  if (offset === 0) return `${time} (hoje)`;
  if (offset === 1) return `${time} (amanhã)`;
  if (offset === -1) return `${time} (ontem)`;
  const day = date.toLocaleDateString('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
  });
  return `${time} (${day})`;
}
