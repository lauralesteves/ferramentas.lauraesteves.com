import { describe, expect, it } from 'vitest';
import {
  downsample,
  freqToMidi,
  midiToFreq,
  mixToMono,
  noteName,
  rms,
  yin,
} from './pitch';

const sine = (freq: number, sr: number, length: number, amp = 0.5) => {
  const out = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    out[i] = amp * Math.sin((2 * Math.PI * freq * i) / sr);
  }
  return out;
};

describe('yin', () => {
  it('detecta 440 Hz com erro menor que 1%', () => {
    const { freq, confidence } = yin(sine(440, 44100, 2048), 44100);
    expect(Math.abs(freq - 440) / 440).toBeLessThan(0.01);
    expect(confidence).toBeGreaterThan(0.8);
  });

  it('detecta notas graves e agudas', () => {
    for (const f of [110, 261.63, 880]) {
      const { freq } = yin(sine(f, 22050, 2048), 22050);
      expect(Math.abs(freq - f) / f).toBeLessThan(0.01);
    }
  });

  it('retorna 0 para ruído', () => {
    let seed = 1;
    const noise = new Float32Array(2048).map(() => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647 - 0.5;
    });
    expect(yin(noise, 44100, { threshold: 0.1 }).freq).toBe(0);
  });
});

describe('conversões', () => {
  it('converte frequência em nota MIDI', () => {
    expect(freqToMidi(440)).toBeCloseTo(69);
    expect(Math.round(freqToMidi(261.63))).toBe(60);
    expect(midiToFreq(81)).toBeCloseTo(880);
  });

  it('nomeia notas em português com cifra', () => {
    expect(noteName(69)).toBe('Lá4 (A4)');
    expect(noteName(60)).toBe('Dó4 (C4)');
    expect(noteName(61)).toBe('Dó♯4 (C#4)');
  });

  it('calcula RMS, mistura canais e reamostra', () => {
    expect(rms(new Float32Array([1, -1, 1, -1]))).toBe(1);
    const mono = mixToMono([
      new Float32Array([1, 0]),
      new Float32Array([0, 1]),
    ]);
    expect(Array.from(mono)).toEqual([0.5, 0.5]);
    const ds = downsample(new Float32Array([1, 3, 5, 7]), 44100, 22050);
    expect(ds.sampleRate).toBe(22050);
    expect(Array.from(ds.data)).toEqual([2, 6]);
  });
});
