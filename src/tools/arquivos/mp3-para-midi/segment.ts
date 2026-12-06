/** Análise quadro a quadro e segmentação em notas. */
import { freqToMidi, rms, yin } from './pitch';

export interface Frame {
  /** Instante do início do quadro, em segundos. */
  time: number;
  /** Nota MIDI arredondada, ou -1 para silêncio / sem altura. */
  midi: number;
  rms: number;
}

export interface Note {
  midi: number;
  /** Início em segundos. */
  start: number;
  /** Duração em segundos. */
  duration: number;
  /** 1 a 127. */
  velocity: number;
}

export interface AnalyzeOptions {
  frameSize?: number;
  hop?: number;
  /** Limiar do YIN. */
  yinThreshold?: number;
  /** RMS mínimo para considerar que há som. */
  silenceRms?: number;
  minFreq?: number;
  maxFreq?: number;
  onProgress?: (fraction: number) => void;
}

export function analyzeFrames(
  data: Float32Array,
  sampleRate: number,
  {
    frameSize = 2048,
    hop = 256,
    yinThreshold = 0.15,
    silenceRms = 0.01,
    minFreq = 55,
    maxFreq = 1760,
    onProgress,
  }: AnalyzeOptions = {},
): Frame[] {
  const frames: Frame[] = [];
  const total = Math.max(0, Math.floor((data.length - frameSize) / hop) + 1);
  const step = Math.max(1, Math.floor(total / 50));
  for (let k = 0; k < total; k++) {
    const offset = k * hop;
    const frame = data.subarray(offset, offset + frameSize);
    const level = rms(frame);
    let midi = -1;
    if (level >= silenceRms) {
      const { freq } = yin(frame, sampleRate, {
        threshold: yinThreshold,
        minFreq,
        maxFreq,
      });
      if (freq > 0) midi = Math.round(freqToMidi(freq));
    }
    frames.push({ time: offset / sampleRate, midi, rms: level });
    if (onProgress && k % step === 0) onProgress(k / total);
  }
  onProgress?.(1);
  return frames;
}

/** Filtro de mediana nas notas (silêncio conta como valor -1). */
export function medianSmooth(values: number[], window = 5): number[] {
  if (window <= 1) return values.slice();
  const half = Math.floor(window / 2);
  return values.map((_, i) => {
    const slice = values
      .slice(Math.max(0, i - half), Math.min(values.length, i + half + 1))
      .sort((a, b) => a - b);
    return slice[Math.floor(slice.length / 2)];
  });
}

export interface SegmentOptions {
  /** Duração de cada quadro (hop) em segundos. */
  hopSeconds: number;
  /** Notas mais curtas que isso são descartadas. */
  minDuration?: number;
  /** Janela da mediana, em quadros. */
  smoothing?: number;
}

/** Junta quadros consecutivos com a mesma nota e descarta notas curtas. */
export function segmentNotes(
  frames: Frame[],
  { hopSeconds, minDuration = 0.08, smoothing = 5 }: SegmentOptions,
): Note[] {
  const midis = medianSmooth(
    frames.map((f) => f.midi),
    smoothing,
  );
  const raw: { midi: number; from: number; to: number; peak: number }[] = [];
  let current: (typeof raw)[number] | null = null;
  for (let i = 0; i < midis.length; i++) {
    const m = midis[i];
    if (current && m === current.midi) {
      current.to = i;
      current.peak = Math.max(current.peak, frames[i].rms);
      continue;
    }
    if (current) raw.push(current);
    current = m >= 0 ? { midi: m, from: i, to: i, peak: frames[i].rms } : null;
  }
  if (current) raw.push(current);

  const kept = raw.filter(
    (r) => (r.to - r.from + 1) * hopSeconds >= minDuration,
  );
  const loudest = kept.reduce((max, r) => Math.max(max, r.peak), 0) || 1;
  return kept.map((r) => ({
    midi: r.midi,
    start: frames[r.from].time,
    duration: (r.to - r.from + 1) * hopSeconds,
    velocity: Math.max(
      30,
      Math.min(127, Math.round(40 + 87 * (r.peak / loudest))),
    ),
  }));
}

/** Aplica transposição em semitons, mantendo no intervalo MIDI 0–127. */
export const transpose = (notes: Note[], semitones: number): Note[] =>
  notes
    .map((n) => ({ ...n, midi: n.midi + semitones }))
    .filter((n) => n.midi >= 0 && n.midi <= 127);
