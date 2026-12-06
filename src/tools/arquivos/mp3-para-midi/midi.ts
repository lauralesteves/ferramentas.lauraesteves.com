/** Codificador mínimo de Standard MIDI File (formato 0, uma trilha). */

export interface MidiNote {
  midi: number;
  /** Início em segundos. */
  start: number;
  /** Duração em segundos. */
  duration: number;
  velocity: number;
}

export interface MidiOptions {
  bpm?: number;
  /** Programa General MIDI (0 a 127). 0 = piano acústico. */
  program?: number;
  /** Pulsos por semínima. */
  ppq?: number;
  channel?: number;
}

/** Quantidade de comprimento variável (VLQ) usada nos delta-times. */
export function encodeVlq(value: number): number[] {
  if (!Number.isInteger(value) || value < 0 || value > 0x0fffffff) {
    throw new RangeError(`VLQ fora do intervalo: ${value}`);
  }
  const bytes = [value & 0x7f];
  let rest = value >>> 7;
  while (rest > 0) {
    bytes.unshift((rest & 0x7f) | 0x80);
    rest >>>= 7;
  }
  return bytes;
}

const u32 = (n: number) => [
  (n >>> 24) & 0xff,
  (n >>> 16) & 0xff,
  (n >>> 8) & 0xff,
  n & 0xff,
];
const u16 = (n: number) => [(n >>> 8) & 0xff, n & 0xff];
const ascii = (s: string) => Array.from(s, (c) => c.charCodeAt(0));

interface Event {
  tick: number;
  /** Ordem dentro do mesmo tick: note off antes de note on. */
  order: number;
  bytes: number[];
}

export function encodeMidi(
  notes: MidiNote[],
  { bpm = 120, program = 0, ppq = 480, channel = 0 }: MidiOptions = {},
): Uint8Array<ArrayBuffer> {
  const ch = channel & 0x0f;
  const ticksPerSecond = (ppq * bpm) / 60;
  const toTick = (s: number) => Math.max(0, Math.round(s * ticksPerSecond));
  const usPerQuarter = Math.round(60_000_000 / bpm);

  const events: Event[] = [];
  for (const n of notes) {
    const key = Math.max(0, Math.min(127, Math.round(n.midi)));
    const vel = Math.max(1, Math.min(127, Math.round(n.velocity)));
    const on = toTick(n.start);
    const off = Math.max(on + 1, toTick(n.start + n.duration));
    events.push({ tick: on, order: 1, bytes: [0x90 | ch, key, vel] });
    events.push({ tick: off, order: 0, bytes: [0x80 | ch, key, 0] });
  }
  events.sort((a, b) => a.tick - b.tick || a.order - b.order);

  const track: number[] = [
    // Tempo.
    0x00,
    0xff,
    0x51,
    0x03,
    (usPerQuarter >> 16) & 0xff,
    (usPerQuarter >> 8) & 0xff,
    usPerQuarter & 0xff,
    // Compasso 4/4.
    0x00,
    0xff,
    0x58,
    0x04,
    0x04,
    0x02,
    0x18,
    0x08,
    // Troca de programa (instrumento).
    0x00,
    0xc0 | ch,
    Math.max(0, Math.min(127, Math.round(program))),
  ];
  let last = 0;
  for (const e of events) {
    track.push(...encodeVlq(e.tick - last), ...e.bytes);
    last = e.tick;
  }
  track.push(0x00, 0xff, 0x2f, 0x00);

  const header = [
    ...ascii('MThd'),
    ...u32(6),
    ...u16(0),
    ...u16(1),
    ...u16(ppq),
  ];
  return new Uint8Array([
    ...header,
    ...ascii('MTrk'),
    ...u32(track.length),
    ...track,
  ]);
}

/** Alguns programas General MIDI úteis para melodia. */
export const PROGRAMS: { value: number; label: string }[] = [
  { value: 0, label: 'Piano acústico' },
  { value: 4, label: 'Piano elétrico' },
  { value: 11, label: 'Vibrafone' },
  { value: 19, label: 'Órgão de igreja' },
  { value: 24, label: 'Violão (nylon)' },
  { value: 25, label: 'Violão (aço)' },
  { value: 33, label: 'Baixo elétrico' },
  { value: 40, label: 'Violino' },
  { value: 42, label: 'Violoncelo' },
  { value: 48, label: 'Cordas' },
  { value: 52, label: 'Coro "aah"' },
  { value: 56, label: 'Trompete' },
  { value: 65, label: 'Sax alto' },
  { value: 71, label: 'Clarinete' },
  { value: 73, label: 'Flauta' },
  { value: 80, label: 'Sintetizador (onda quadrada)' },
];
