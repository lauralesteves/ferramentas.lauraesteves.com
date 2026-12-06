import { describe, expect, it } from 'vitest';
import {
  detectUnit,
  formatLong,
  formatShort,
  isoInZone,
  offsetMinutes,
  parseLocalInput,
  parseTimestamp,
  relativeTime,
  toLocalInput,
  zonedToEpoch,
} from './lib';

const SP = 'America/Sao_Paulo';

describe('parseTimestamp', () => {
  it('detecta a unidade pelos dígitos', () => {
    expect(detectUnit(1733500000)).toBe('s');
    expect(detectUnit(1733500000000)).toBe('ms');
    expect(detectUnit(1733500000000000)).toBe('us');
    expect(detectUnit(1733500000000000000)).toBe('ns');
    expect(parseTimestamp('1733500000', 'auto')).toEqual({
      ms: 1733500000000,
      unit: 's',
    });
    expect(parseTimestamp('1733500000123', 'auto')?.unit).toBe('ms');
    expect(parseTimestamp('1.5', 's')?.ms).toBe(1500);
    expect(parseTimestamp('abc', 'auto')).toBeNull();
  });
});

describe('fusos', () => {
  const d = new Date('2024-12-06T15:30:45Z');

  it('formata em pt-BR', () => {
    expect(formatShort(d, 'UTC')).toBe('06/12/2024, 15:30:45');
    expect(formatShort(d, SP)).toBe('06/12/2024, 12:30:45');
    expect(formatLong(d, SP)).toMatch(/sexta-feira, 6 de dezembro de 2024/);
  });

  it('calcula deslocamento e ISO', () => {
    expect(offsetMinutes(d, SP)).toBe(-180);
    expect(isoInZone(d, SP)).toBe('2024-12-06T12:30:45.000-03:00');
    expect(isoInZone(d, 'UTC')).toBe('2024-12-06T15:30:45.000Z');
    // Horário de verão de 2018 em São Paulo (-02:00).
    expect(offsetMinutes(new Date('2018-12-01T12:00:00Z'), SP)).toBe(-120);
  });

  it('converte data de parede em instante', () => {
    const f = parseLocalInput('2024-12-06T12:30:45');
    expect(f && zonedToEpoch(f, SP)).toBe(d.getTime());
    expect(f && zonedToEpoch(f, 'UTC')).toBe(Date.UTC(2024, 11, 6, 12, 30, 45));
    expect(toLocalInput(d, SP)).toBe('2024-12-06T12:30:45');
  });
});

describe('relativeTime', () => {
  it('descreve em português', () => {
    const now = Date.UTC(2024, 0, 10);
    expect(relativeTime(now - 3 * 86400000, now)).toBe('há 3 dias');
    expect(relativeTime(now + 2 * 3600000, now)).toBe('em 2 horas');
  });
});
