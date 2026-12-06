/** Detecção de altura (pitch) monofônica com o algoritmo YIN. */

export interface YinOptions {
  /** Limiar da diferença normalizada (0,05 a 0,3). Menor = mais exigente. */
  threshold?: number;
  minFreq?: number;
  maxFreq?: number;
}

export interface PitchResult {
  /** Frequência em Hz, ou 0 quando não há altura confiável. */
  freq: number;
  /** Confiança de 0 a 1 (1 - diferença normalizada no período escolhido). */
  confidence: number;
}

/** Estima a frequência fundamental de um quadro de áudio. */
export function yin(
  frame: Float32Array,
  sampleRate: number,
  { threshold = 0.15, minFreq = 50, maxFreq = 2000 }: YinOptions = {},
): PitchResult {
  const half = Math.floor(frame.length / 2);
  const minTau = Math.max(2, Math.floor(sampleRate / maxFreq));
  const maxTau = Math.min(half - 1, Math.ceil(sampleRate / minFreq));
  if (maxTau <= minTau) return { freq: 0, confidence: 0 };

  const diff = new Float32Array(maxTau + 1);
  for (let tau = 1; tau <= maxTau; tau++) {
    let sum = 0;
    for (let i = 0; i < half; i++) {
      const d = frame[i] - frame[i + tau];
      sum += d * d;
    }
    diff[tau] = sum;
  }

  // Diferença média cumulativa normalizada.
  const cmnd = new Float32Array(maxTau + 1);
  cmnd[0] = 1;
  let running = 0;
  for (let tau = 1; tau <= maxTau; tau++) {
    running += diff[tau];
    cmnd[tau] = running === 0 ? 1 : (diff[tau] * tau) / running;
  }

  let tauEstimate = -1;
  for (let tau = minTau; tau <= maxTau; tau++) {
    if (cmnd[tau] < threshold) {
      while (tau + 1 <= maxTau && cmnd[tau + 1] < cmnd[tau]) tau++;
      tauEstimate = tau;
      break;
    }
  }
  if (tauEstimate === -1) return { freq: 0, confidence: 0 };

  // Interpolação parabólica para precisão abaixo de uma amostra.
  let better = tauEstimate;
  if (tauEstimate > 1 && tauEstimate < maxTau) {
    const s0 = cmnd[tauEstimate - 1];
    const s1 = cmnd[tauEstimate];
    const s2 = cmnd[tauEstimate + 1];
    const denom = s0 + s2 - 2 * s1;
    if (denom !== 0) better = tauEstimate + (s0 - s2) / (2 * denom);
  }

  return {
    freq: sampleRate / better,
    confidence: Math.max(0, Math.min(1, 1 - cmnd[tauEstimate])),
  };
}

export function rms(frame: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < frame.length; i++) sum += frame[i] * frame[i];
  return frame.length ? Math.sqrt(sum / frame.length) : 0;
}

/** Converte frequência (Hz) para número de nota MIDI fracionário (A4 = 69). */
export const freqToMidi = (freq: number): number =>
  69 + 12 * Math.log2(freq / 440);

export const midiToFreq = (midi: number): number =>
  440 * 2 ** ((midi - 69) / 12);

const NAMES_PT = [
  'Dó',
  'Dó♯',
  'Ré',
  'Ré♯',
  'Mi',
  'Fá',
  'Fá♯',
  'Sol',
  'Sol♯',
  'Lá',
  'Lá♯',
  'Si',
];
const NAMES_EN = [
  'C',
  'C#',
  'D',
  'D#',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'A#',
  'B',
];

/** Nome da nota no padrão brasileiro com a cifra entre parênteses: "Lá4 (A4)". */
export function noteName(midi: number): string {
  const n = Math.round(midi);
  const octave = Math.floor(n / 12) - 1;
  const pc = ((n % 12) + 12) % 12;
  return `${NAMES_PT[pc]}${octave} (${NAMES_EN[pc]}${octave})`;
}

/** Mistura canais em mono. */
export function mixToMono(channels: Float32Array[]): Float32Array {
  if (channels.length === 1) return channels[0];
  const length = channels[0]?.length ?? 0;
  const out = new Float32Array(length);
  for (const ch of channels) {
    for (let i = 0; i < length; i++) out[i] += ch[i];
  }
  for (let i = 0; i < length; i++) out[i] /= channels.length;
  return out;
}

/** Reamostragem simples por média de blocos (fator inteiro). */
export function downsample(
  data: Float32Array,
  sampleRate: number,
  target: number,
): { data: Float32Array; sampleRate: number } {
  const factor = Math.floor(sampleRate / target);
  if (factor <= 1) return { data, sampleRate };
  const out = new Float32Array(Math.floor(data.length / factor));
  for (let i = 0; i < out.length; i++) {
    let sum = 0;
    const base = i * factor;
    for (let j = 0; j < factor; j++) sum += data[base + j];
    out[i] = sum / factor;
  }
  return { data: out, sampleRate: sampleRate / factor };
}
