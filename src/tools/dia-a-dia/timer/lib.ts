/** Estado puro do timer (contagem regressiva). Tempos em ms de performance.now(). */
export interface TimerState {
  /** Duração total configurada. */
  duration: number;
  /** Instante em que termina, se estiver correndo. */
  endsAt: number | null;
  /** Tempo restante quando pausado. */
  remaining: number;
}

export const MAX_DURATION = 100 * 3600 * 1000 - 1000;

export const PRESETS_MIN = [1, 3, 5, 10, 15, 25, 30, 45, 60];

/** Horas, minutos e segundos (texto livre) → ms. Campos vazios valem 0. */
export function durationFromParts(h: string, m: string, s: string): number {
  const read = (v: string) => {
    if (v.trim() === '') return 0;
    const n = Number(v.trim().replace(',', '.'));
    return Number.isFinite(n) && n >= 0 ? n : Number.NaN;
  };
  const total = (read(h) * 3600 + read(m) * 60 + read(s)) * 1000;
  if (!Number.isFinite(total)) return Number.NaN;
  return Math.min(Math.round(total), MAX_DURATION);
}

/** ms → partes inteiras para preencher os campos. */
export function partsFromDuration(ms: number) {
  const total = Math.round(ms / 1000);
  return {
    h: Math.floor(total / 3600),
    m: Math.floor((total % 3600) / 60),
    s: total % 60,
  };
}

export const create = (duration: number): TimerState => ({
  duration,
  endsAt: null,
  remaining: duration,
});

export const remaining = (state: TimerState, now: number) =>
  state.endsAt === null ? state.remaining : Math.max(0, state.endsAt - now);

export const isRunning = (state: TimerState) => state.endsAt !== null;

export const start = (state: TimerState, now: number): TimerState =>
  state.endsAt !== null || state.remaining <= 0
    ? state
    : { ...state, endsAt: now + state.remaining };

export const pause = (state: TimerState, now: number): TimerState =>
  state.endsAt === null
    ? state
    : { ...state, endsAt: null, remaining: remaining(state, now) };

/** Soma (ou subtrai) tempo, inclusive com o timer correndo. */
export function addTime(
  state: TimerState,
  deltaMs: number,
  now: number,
): TimerState {
  const left = remaining(state, now);
  const nextLeft = Math.max(0, Math.min(MAX_DURATION, left + deltaMs));
  const duration = Math.max(state.duration + (nextLeft - left), nextLeft);
  return state.endsAt === null
    ? { ...state, duration, remaining: nextLeft }
    : { ...state, duration, endsAt: now + nextLeft };
}

/** Fração concluída, de 0 a 1. */
export const progress = (state: TimerState, now: number) =>
  state.duration > 0 ? 1 - remaining(state, now) / state.duration : 0;
