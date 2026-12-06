import { describe, expect, it } from 'vitest';
import {
  elapsed,
  initialState,
  lap,
  lapRows,
  pause,
  start,
  toggle,
} from './lib';

describe('cronômetro', () => {
  it('acumula entre pausas', () => {
    let s = start(initialState, 1000);
    expect(elapsed(s, 1500)).toBe(500);
    s = pause(s, 2000);
    expect(elapsed(s, 9999)).toBe(1000);
    s = toggle(s, 5000);
    expect(elapsed(s, 5250)).toBe(1250);
  });

  it('registra voltas com parcial e total', () => {
    let s = start(initialState, 0);
    s = lap(s, 1000);
    s = lap(s, 3000);
    s = lap(s, 3500);
    const rows = lapRows(s.laps);
    expect(rows.map((r) => r.number)).toEqual([3, 2, 1]);
    expect(rows.map((r) => r.split)).toEqual([500, 2000, 1000]);
    expect(rows[0].best).toBe(true);
    expect(rows[1].worst).toBe(true);
    expect(rows[2].total).toBe(1000);
  });

  it('não marca volta zerada', () => {
    expect(lap(initialState, 100).laps).toEqual([]);
  });
});
