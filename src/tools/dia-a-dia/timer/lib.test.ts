import { describe, expect, it } from 'vitest';
import {
  addTime,
  create,
  durationFromParts,
  partsFromDuration,
  pause,
  progress,
  remaining,
  start,
} from './lib';

describe('timer', () => {
  it('converte partes em ms', () => {
    expect(durationFromParts('1', '2', '3')).toBe(3_723_000);
    expect(durationFromParts('', '5', '')).toBe(300_000);
    expect(durationFromParts('', '1,5', '')).toBe(90_000);
    expect(durationFromParts('x', '', '')).toBeNaN();
    expect(partsFromDuration(3_723_000)).toEqual({ h: 1, m: 2, s: 3 });
  });

  it('conta, pausa e retoma', () => {
    let t = start(create(10_000), 0);
    expect(remaining(t, 4000)).toBe(6000);
    t = pause(t, 4000);
    expect(remaining(t, 99_999)).toBe(6000);
    t = start(t, 10_000);
    expect(remaining(t, 16_000)).toBe(0);
    expect(remaining(t, 20_000)).toBe(0);
    expect(progress(t, 13_000)).toBeCloseTo(0.7);
  });

  it('adiciona tempo correndo', () => {
    let t = start(create(60_000), 0);
    t = addTime(t, 60_000, 30_000);
    expect(remaining(t, 30_000)).toBe(90_000);
    expect(t.duration).toBe(120_000);
  });

  it('não começa zerado', () => {
    expect(start(create(0), 0).endsAt).toBeNull();
  });
});
