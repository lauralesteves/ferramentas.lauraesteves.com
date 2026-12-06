import { describe, expect, it } from 'vitest';
import {
  analyzeFrames,
  type Frame,
  medianSmooth,
  segmentNotes,
  transpose,
} from './segment';

const frames = (midis: number[], hop = 0.01): Frame[] =>
  midis.map((midi, i) => ({ time: i * hop, midi, rms: midi < 0 ? 0 : 0.2 }));

describe('medianSmooth', () => {
  it('remove picos isolados', () => {
    expect(medianSmooth([60, 60, 72, 60, 60], 3)).toEqual([60, 60, 60, 60, 60]);
  });
});

describe('segmentNotes', () => {
  it('junta quadros iguais e separa por silêncio', () => {
    const f = frames([
      ...Array(20).fill(60),
      ...Array(10).fill(-1),
      ...Array(15).fill(64),
    ]);
    const notes = segmentNotes(f, { hopSeconds: 0.01, smoothing: 1 });
    expect(notes).toHaveLength(2);
    expect(notes[0]).toMatchObject({ midi: 60, start: 0 });
    expect(notes[0].duration).toBeCloseTo(0.2);
    expect(notes[1].midi).toBe(64);
    expect(notes[1].start).toBeCloseTo(0.3);
  });

  it('descarta notas curtas', () => {
    const f = frames([...Array(3).fill(60), -1, ...Array(20).fill(62)]);
    const notes = segmentNotes(f, {
      hopSeconds: 0.01,
      minDuration: 0.05,
      smoothing: 1,
    });
    expect(notes.map((n) => n.midi)).toEqual([62]);
  });

  it('velocidade proporcional ao volume', () => {
    const f: Frame[] = [
      ...Array.from({ length: 10 }, (_, i) => ({
        time: i * 0.01,
        midi: 60,
        rms: 0.4,
      })),
      ...Array.from({ length: 10 }, (_, i) => ({
        time: (10 + i) * 0.01,
        midi: 62,
        rms: 0.1,
      })),
    ];
    const [a, b] = segmentNotes(f, { hopSeconds: 0.01, smoothing: 1 });
    expect(a.velocity).toBe(127);
    expect(b.velocity).toBeLessThan(a.velocity);
  });

  it('transpõe e remove notas fora do intervalo', () => {
    const notes = [
      { midi: 60, start: 0, duration: 1, velocity: 100 },
      { midi: 126, start: 1, duration: 1, velocity: 100 },
    ];
    expect(transpose(notes, 2).map((n) => n.midi)).toEqual([62]);
  });
});

describe('analyzeFrames', () => {
  it('encontra Lá4 e Dó5 em uma sequência de senoides', () => {
    const sr = 22050;
    const seg = (freq: number, seconds: number) =>
      Array.from({ length: Math.round(sr * seconds) }, (_, i) =>
        freq ? 0.4 * Math.sin((2 * Math.PI * freq * i) / sr) : 0,
      );
    const data = new Float32Array([
      ...seg(440, 0.5),
      ...seg(0, 0.2),
      ...seg(523.25, 0.5),
    ]);
    const hop = 220;
    const f = analyzeFrames(data, sr, { hop });
    const notes = segmentNotes(f, { hopSeconds: hop / sr });
    expect(notes.map((n) => n.midi)).toEqual([69, 72]);
  });
});
