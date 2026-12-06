import { describe, expect, it } from 'vitest';
import {
  formatClock,
  formatMinutes,
  formatWhen,
  parseTimeOfDay,
} from './a-tempo';

describe('formatClock', () => {
  it('formata com centésimos', () => {
    expect(formatClock(0)).toBe('00:00,00');
    expect(formatClock(61_234)).toBe('01:01,23');
    expect(formatClock(3_723_450)).toBe('1:02:03,45');
  });
  it('arredonda para cima sem centésimos', () => {
    expect(formatClock(400, false)).toBe('00:01');
    expect(formatClock(60_000, false)).toBe('01:00');
    expect(formatClock(-5, false)).toBe('00:00');
  });
});

describe('formatMinutes', () => {
  it('formata minutos, horas e dias', () => {
    expect(formatMinutes(45)).toBe('45 min');
    expect(formatMinutes(120)).toBe('2 h');
    expect(formatMinutes(135)).toBe('2 h 15 min');
    expect(formatMinutes(1440 + 180)).toBe('1 dia 3 h');
    expect(formatMinutes(Number.NaN)).toBe('—');
  });
});

describe('parseTimeOfDay', () => {
  it('lê HH:MM', () => {
    expect(parseTimeOfDay('19:30')).toBe(19 * 60 + 30);
    expect(parseTimeOfDay('7:05')).toBe(425);
    expect(parseTimeOfDay('24:00')).toBeNaN();
    expect(parseTimeOfDay('abc')).toBeNaN();
  });
});

describe('formatWhen', () => {
  it('indica hoje e amanhã', () => {
    const ref = new Date(2026, 0, 10, 12, 0);
    expect(formatWhen(new Date(2026, 0, 10, 18, 5), ref)).toBe('18:05 (hoje)');
    expect(formatWhen(new Date(2026, 0, 11, 8, 0), ref)).toBe('08:00 (amanhã)');
  });
});
