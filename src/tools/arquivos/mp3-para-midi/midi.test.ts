import { describe, expect, it } from 'vitest';
import { encodeMidi, encodeVlq } from './midi';

describe('encodeVlq', () => {
  it.each([
    [0, [0x00]],
    [0x40, [0x40]],
    [0x7f, [0x7f]],
    [0x80, [0x81, 0x00]],
    [0x2000, [0xc0, 0x00]],
    [0x3fff, [0xff, 0x7f]],
    [0x4000, [0x81, 0x80, 0x00]],
    [0x0fffffff, [0xff, 0xff, 0xff, 0x7f]],
  ])('codifica %i', (value, bytes) => {
    expect(encodeVlq(value)).toEqual(bytes);
  });

  it('rejeita valores inválidos', () => {
    expect(() => encodeVlq(-1)).toThrow();
    expect(() => encodeVlq(0x10000000)).toThrow();
  });
});

describe('encodeMidi', () => {
  const notes = [
    { midi: 60, start: 0, duration: 0.5, velocity: 100 },
    { midi: 64, start: 0.5, duration: 0.5, velocity: 90 },
  ];
  const bytes = encodeMidi(notes, { bpm: 120, program: 40, ppq: 480 });
  const view = new DataView(bytes.buffer);
  const text = (at: number) => String.fromCharCode(...bytes.slice(at, at + 4));

  it('escreve o cabeçalho MThd formato 0, uma trilha', () => {
    expect(text(0)).toBe('MThd');
    expect(view.getUint32(4)).toBe(6);
    expect(view.getUint16(8)).toBe(0);
    expect(view.getUint16(10)).toBe(1);
    expect(view.getUint16(12)).toBe(480);
  });

  it('o comprimento da trilha bate com os bytes', () => {
    expect(text(14)).toBe('MTrk');
    expect(view.getUint32(18)).toBe(bytes.length - 22);
  });

  it('inclui tempo, programa, notas e fim de trilha', () => {
    const track = Array.from(bytes.slice(22));
    // Tempo de 120 BPM = 500000 µs = 0x07A120.
    expect(track.slice(0, 7)).toEqual([0, 0xff, 0x51, 3, 0x07, 0xa1, 0x20]);
    expect(track.slice(15, 18)).toEqual([0, 0xc0, 40]);
    // Primeira nota em t=0.
    expect(track.slice(18, 22)).toEqual([0, 0x90, 60, 100]);
    // 0,5 s a 120 BPM = 480 ticks = VLQ 0x83 0x60. Note off antes do próximo note on.
    expect(track.slice(22, 27)).toEqual([0x83, 0x60, 0x80, 60, 0]);
    expect(track.slice(27, 31)).toEqual([0, 0x90, 64, 90]);
    expect(track.slice(-4)).toEqual([0, 0xff, 0x2f, 0]);
  });

  it('gera arquivo válido sem notas', () => {
    const empty = encodeMidi([]);
    expect(new DataView(empty.buffer).getUint32(18)).toBe(empty.length - 22);
  });
});
