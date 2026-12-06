/** Estado puro do cronômetro. Os tempos vêm de performance.now(). */
export interface StopwatchState {
  /** Momento (ms) em que a contagem atual começou; null se pausado. */
  startedAt: number | null;
  /** Tempo acumulado antes da contagem atual. */
  accumulated: number;
  /** Totais (ms) em que cada volta foi marcada, em ordem. */
  laps: number[];
}

export const initialState: StopwatchState = {
  startedAt: null,
  accumulated: 0,
  laps: [],
};

export const elapsed = (state: StopwatchState, now: number): number =>
  state.accumulated + (state.startedAt === null ? 0 : now - state.startedAt);

export const isRunning = (state: StopwatchState) => state.startedAt !== null;

export const start = (state: StopwatchState, now: number): StopwatchState =>
  isRunning(state) ? state : { ...state, startedAt: now };

export const pause = (state: StopwatchState, now: number): StopwatchState =>
  isRunning(state)
    ? { ...state, accumulated: elapsed(state, now), startedAt: null }
    : state;

export const toggle = (state: StopwatchState, now: number) =>
  isRunning(state) ? pause(state, now) : start(state, now);

export const lap = (state: StopwatchState, now: number): StopwatchState => {
  const total = elapsed(state, now);
  if (total <= 0) return state;
  return { ...state, laps: [...state.laps, total] };
};

export const reset = (): StopwatchState => initialState;

export interface LapRow {
  number: number;
  split: number;
  total: number;
  best: boolean;
  worst: boolean;
}

/** Linhas de voltas (mais recente primeiro) com parcial, total e melhor/pior. */
export function lapRows(laps: number[]): LapRow[] {
  const splits = laps.map((total, i) => total - (i === 0 ? 0 : laps[i - 1]));
  const marks = splits.length >= 2;
  const min = Math.min(...splits);
  const max = Math.max(...splits);
  return splits
    .map((split, i) => ({
      number: i + 1,
      split,
      total: laps[i],
      best: marks && split === min,
      worst: marks && split === max && max !== min,
    }))
    .reverse();
}

/** Texto das voltas para copiar. */
export function lapsToText(rows: LapRow[], format: (ms: number) => string) {
  return [...rows]
    .reverse()
    .map(
      (row) =>
        `Volta ${row.number}\t${format(row.split)}\t${format(row.total)}`,
    )
    .join('\n');
}
