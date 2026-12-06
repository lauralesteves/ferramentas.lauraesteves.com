import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Field,
  FileDrop,
  Panel,
  Segmented,
  Stat,
  StatGrid,
} from '../../../components/ui';
import { downloadBlob } from '../../../lib/download';
import { formatBytes, formatNumber, parseNumber } from '../../../lib/format';
import { encodeMidi, PROGRAMS } from './midi';
import { midiToFreq, mixToMono, noteName } from './pitch';
import { type Frame, type Note, segmentNotes, transpose } from './segment';
import type { WorkerRequest, WorkerResponse } from './worker';

type Sensitivity = 'rigorosa' | 'normal' | 'sensivel';

const YIN_THRESHOLD: Record<Sensitivity, number> = {
  rigorosa: 0.1,
  normal: 0.15,
  sensivel: 0.25,
};

/** Acima disso a análise fica lenta demais para o navegador. */
const MAX_SECONDS = 10 * 60;
const TABLE_LIMIT = 300;

interface Loaded {
  file: File;
  buffer: AudioBuffer;
  mono: Float32Array;
}

const formatTime = (seconds: number) => {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0').replace('.', ',')}`;
};

export default function Mp3ParaMidi() {
  const id = useId();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [error, setError] = useState('');
  const [decoding, setDecoding] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [analysis, setAnalysis] = useState<{
    frames: Frame[];
    hopSeconds: number;
  } | null>(null);

  const [sensitivity, setSensitivity] = useState<Sensitivity>('normal');
  const [silenceDb, setSilenceDb] = useState(-40);
  const [minMs, setMinMs] = useState('80');
  const [smoothing, setSmoothing] = useState(5);
  const [bpm, setBpm] = useState('120');
  const [program, setProgram] = useState(0);
  const [semitones, setSemitones] = useState(0);
  const [playing, setPlaying] = useState<'notas' | 'original' | null>(null);

  const audioCtx = useRef<AudioContext | null>(null);
  const worker = useRef<Worker | null>(null);

  const stop = useCallback(() => {
    audioCtx.current?.close();
    audioCtx.current = null;
    setPlaying(null);
  }, []);

  useEffect(
    () => () => {
      worker.current?.terminate();
      audioCtx.current?.close();
    },
    [],
  );

  const handleFiles = async ([file]: File[]) => {
    if (!file) return;
    stop();
    setError('');
    setAnalysis(null);
    setLoaded(null);
    setDecoding(true);
    try {
      const ctx = new AudioContext();
      const buffer = await ctx.decodeAudioData(await file.arrayBuffer());
      await ctx.close();
      if (buffer.duration > MAX_SECONDS) {
        throw new Error(
          'O áudio tem mais de 10 minutos. Corte um trecho menor com a melodia e tente de novo.',
        );
      }
      const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) =>
        buffer.getChannelData(i),
      );
      setLoaded({ file, buffer, mono: mixToMono(channels) });
    } catch (err) {
      setError(
        err instanceof Error && err.message.startsWith('O áudio')
          ? err.message
          : 'Não consegui decodificar este arquivo. Use MP3, WAV, OGG, M4A ou FLAC que o seu navegador saiba tocar.',
      );
    } finally {
      setDecoding(false);
    }
  };

  // Roda a detecção no worker sempre que o áudio ou a análise mudam.
  useEffect(() => {
    if (!loaded) return;
    const timer = setTimeout(() => {
      worker.current?.terminate();
      const w = new Worker(new URL('./worker.ts', import.meta.url), {
        type: 'module',
      });
      worker.current = w;
      setProgress(0);
      w.onmessage = (event: MessageEvent<WorkerResponse>) => {
        const msg = event.data;
        if (msg.type === 'progress') setProgress(msg.value);
        else {
          if (msg.type === 'done') {
            setAnalysis({ frames: msg.frames, hopSeconds: msg.hopSeconds });
          } else setError(`Falha na análise: ${msg.message}`);
          setProgress(null);
          w.terminate();
          if (worker.current === w) worker.current = null;
        }
      };
      const samples = loaded.mono.slice();
      const request: WorkerRequest = {
        samples,
        sampleRate: loaded.buffer.sampleRate,
        yinThreshold: YIN_THRESHOLD[sensitivity],
        silenceRms: 10 ** (silenceDb / 20),
      };
      w.postMessage(request, [samples.buffer]);
    }, 250);
    return () => clearTimeout(timer);
  }, [loaded, sensitivity, silenceDb]);

  const minDuration = Math.max(0, parseNumber(minMs) || 0) / 1000;
  const tempo = parseNumber(bpm);
  const validBpm = Number.isFinite(tempo) && tempo >= 20 && tempo <= 300;

  const notes = useMemo<Note[]>(() => {
    if (!analysis) return [];
    return transpose(
      segmentNotes(analysis.frames, {
        hopSeconds: analysis.hopSeconds,
        minDuration,
        smoothing,
      }),
      semitones,
    );
  }, [analysis, minDuration, smoothing, semitones]);

  const range = useMemo(() => {
    if (!notes.length) return null;
    let lo = 127;
    let hi = 0;
    for (const n of notes) {
      lo = Math.min(lo, n.midi);
      hi = Math.max(hi, n.midi);
    }
    return { lo, hi };
  }, [notes]);

  const playNotes = () => {
    stop();
    const ctx = new AudioContext();
    audioCtx.current = ctx;
    const t0 = ctx.currentTime + 0.1;
    const master = ctx.createGain();
    master.gain.value = 0.25;
    master.connect(ctx.destination);
    let end = 0;
    for (const n of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = midiToFreq(n.midi);
      const start = t0 + n.start;
      const stopAt = start + n.duration;
      const peak = n.velocity / 127;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(peak, start + 0.01);
      gain.gain.setValueAtTime(peak, Math.max(start + 0.01, stopAt - 0.03));
      gain.gain.linearRampToValueAtTime(0, stopAt);
      osc.connect(gain).connect(master);
      osc.start(start);
      osc.stop(stopAt + 0.01);
      end = Math.max(end, n.start + n.duration);
    }
    setPlaying('notas');
    setTimeout(
      () => {
        if (audioCtx.current === ctx) stop();
      },
      (end + 0.3) * 1000,
    );
  };

  const playOriginal = () => {
    if (!loaded) return;
    stop();
    const ctx = new AudioContext();
    audioCtx.current = ctx;
    const source = ctx.createBufferSource();
    source.buffer = loaded.buffer;
    source.connect(ctx.destination);
    source.onended = () => {
      if (audioCtx.current === ctx) stop();
    };
    source.start();
    setPlaying('original');
  };

  const download = () => {
    if (!loaded || !validBpm) return;
    const bytes = encodeMidi(notes, { bpm: tempo, program });
    const base = loaded.file.name.replace(/\.[^.]+$/, '') || 'melodia';
    downloadBlob(new Blob([bytes], { type: 'audio/midi' }), `${base}.mid`);
  };

  return (
    <div className="grid gap-4">
      <p className="rounded-xl border border-amber/40 bg-amber/10 p-3 text-sm text-text">
        <strong>Funciona para melodia de uma voz só</strong>: canto, assobio ou
        um instrumento solo tocando uma nota por vez. Acordes, músicas completas
        com banda, bateria, ruído de fundo e muito eco confundem a detecção. As
        notas saem sem quantização: o tempo (BPM) só define a grade do arquivo.
      </p>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="grid content-start gap-4">
          <Panel title="Áudio">
            <FileDrop
              accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac"
              onFiles={handleFiles}
              label="Solte um MP3 (ou WAV, OGG, M4A) aqui ou clique para escolher"
              hint="Até 10 minutos. O arquivo é lido só no seu navegador."
            />
            {decoding && (
              <p className="mt-3 text-sm text-muted" aria-live="polite">
                Decodificando o áudio…
              </p>
            )}
            {error && (
              <p className="mt-3 text-sm text-danger" role="alert">
                {error}
              </p>
            )}
            {loaded && (
              <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted">
                <span className="truncate font-medium text-text">
                  {loaded.file.name}
                </span>
                <span>
                  {formatBytes(loaded.file.size)} ·{' '}
                  {formatTime(loaded.buffer.duration)}
                </span>
              </div>
            )}
          </Panel>

          <Panel title="Detecção">
            <div className="grid gap-4">
              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-text">
                  Exigência da detecção
                </span>
                <Segmented
                  label="Exigência da detecção"
                  value={sensitivity}
                  onChange={setSensitivity}
                  options={[
                    { value: 'rigorosa', label: 'Rigorosa' },
                    { value: 'normal', label: 'Normal' },
                    { value: 'sensivel', label: 'Sensível' },
                  ]}
                />
                <p className="text-xs text-muted">
                  Rigorosa ignora trechos duvidosos; sensível pega mais notas,
                  inclusive algumas erradas.
                </p>
              </div>
              <Field
                label={`Volume mínimo: ${silenceDb} dB`}
                htmlFor={`${id}-silence`}
                hint="Abaixo disso é considerado silêncio. Suba se aparecerem notas no ruído."
              >
                <input
                  id={`${id}-silence`}
                  type="range"
                  min={-70}
                  max={-15}
                  step={1}
                  value={silenceDb}
                  onChange={(e) => setSilenceDb(Number(e.target.value))}
                  className="accent-cyan"
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Duração mínima da nota (ms)"
                  htmlFor={`${id}-min`}
                >
                  <input
                    id={`${id}-min`}
                    className="input"
                    inputMode="numeric"
                    value={minMs}
                    onChange={(e) => setMinMs(e.target.value)}
                  />
                </Field>
                <Field
                  label={`Suavização: ${smoothing} quadros`}
                  htmlFor={`${id}-smooth`}
                  hint="Remove oscilações rápidas (vibrato, ataques)."
                >
                  <input
                    id={`${id}-smooth`}
                    type="range"
                    min={1}
                    max={15}
                    step={2}
                    value={smoothing}
                    onChange={(e) => setSmoothing(Number(e.target.value))}
                    className="accent-cyan"
                  />
                </Field>
              </div>
            </div>
          </Panel>

          <Panel title="Arquivo MIDI">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Tempo (BPM)" htmlFor={`${id}-bpm`}>
                <input
                  id={`${id}-bpm`}
                  className="input"
                  inputMode="decimal"
                  value={bpm}
                  aria-invalid={!validBpm}
                  onChange={(e) => setBpm(e.target.value)}
                />
              </Field>
              <Field label="Transpor (semitons)" htmlFor={`${id}-transp`}>
                <input
                  id={`${id}-transp`}
                  type="number"
                  className="input"
                  min={-24}
                  max={24}
                  value={semitones}
                  onChange={(e) =>
                    setSemitones(
                      Math.max(-24, Math.min(24, Number(e.target.value) || 0)),
                    )
                  }
                />
              </Field>
              <Field label="Instrumento" htmlFor={`${id}-prog`}>
                <select
                  id={`${id}-prog`}
                  className="input"
                  value={program}
                  onChange={(e) => setProgram(Number(e.target.value))}
                >
                  {PROGRAMS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            {!validBpm && (
              <p className="mt-2 text-sm text-danger">
                Use um tempo entre 20 e 300 BPM.
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-primary"
                disabled={!notes.length || !validBpm}
                onClick={download}
              >
                Baixar .mid
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={!notes.length}
                onClick={playing === 'notas' ? stop : playNotes}
              >
                {playing === 'notas' ? 'Parar' : 'Ouvir notas'}
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                disabled={!loaded}
                onClick={playing === 'original' ? stop : playOriginal}
              >
                {playing === 'original' ? 'Parar' : 'Ouvir original'}
              </button>
            </div>
          </Panel>
        </div>

        <div className="grid content-start gap-4">
          <Panel title="Notas detectadas">
            <div aria-live="polite">
              {progress !== null && (
                <div className="mb-3">
                  <p className="mb-1 text-sm text-muted">
                    Analisando… {formatNumber(progress * 100, 0)}%
                  </p>
                  <progress
                    className="h-2 w-full accent-cyan"
                    max={1}
                    value={progress}
                    aria-label="Progresso da análise"
                  />
                </div>
              )}
              {analysis && (
                <StatGrid>
                  <Stat
                    label="Notas"
                    value={formatNumber(notes.length)}
                    highlight
                  />
                  <Stat
                    label="Duração"
                    value={formatTime(loaded?.buffer.duration ?? 0)}
                  />
                  <Stat
                    label="Mais grave"
                    value={range ? noteName(range.lo).split(' ')[0] : '—'}
                  />
                  <Stat
                    label="Mais aguda"
                    value={range ? noteName(range.hi).split(' ')[0] : '—'}
                  />
                </StatGrid>
              )}
              {analysis && !notes.length && progress === null && (
                <p className="mt-3 text-sm text-muted">
                  Nenhuma nota encontrada. Tente a detecção sensível, baixe o
                  volume mínimo ou reduza a duração mínima.
                </p>
              )}
            </div>
            {!loaded && !decoding && (
              <p className="text-sm text-muted">
                Escolha um arquivo de áudio para ver as notas aqui.
              </p>
            )}
            {notes.length > 0 && (
              <PianoRoll
                notes={notes}
                duration={loaded?.buffer.duration ?? 0}
              />
            )}
          </Panel>

          {notes.length > 0 && (
            <Panel title="Lista de notas">
              <div className="max-h-96 overflow-auto rounded-xl border border-line">
                <table className="w-full text-left text-sm">
                  <caption className="sr-only">
                    Notas detectadas, com início, duração e intensidade
                  </caption>
                  <thead className="sticky top-0 bg-surface-2 text-xs uppercase tracking-wide text-muted">
                    <tr>
                      <th scope="col" className="px-3 py-2">
                        #
                      </th>
                      <th scope="col" className="px-3 py-2">
                        Nota
                      </th>
                      <th scope="col" className="px-3 py-2">
                        Início
                      </th>
                      <th scope="col" className="px-3 py-2">
                        Duração
                      </th>
                      <th scope="col" className="px-3 py-2">
                        Intensidade
                      </th>
                    </tr>
                  </thead>
                  <tbody className="font-mono">
                    {notes.slice(0, TABLE_LIMIT).map((n, i) => (
                      <tr
                        key={`${n.start}-${n.midi}`}
                        className="border-t border-line"
                      >
                        <td className="px-3 py-1.5 text-muted">{i + 1}</td>
                        <td className="px-3 py-1.5 font-sans text-text">
                          {noteName(n.midi)}
                        </td>
                        <td className="px-3 py-1.5">{formatTime(n.start)}</td>
                        <td className="px-3 py-1.5">
                          {formatNumber(n.duration * 1000, 0)} ms
                        </td>
                        <td className="px-3 py-1.5">{n.velocity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {notes.length > TABLE_LIMIT && (
                <p className="mt-2 text-xs text-muted">
                  Mostrando as primeiras {TABLE_LIMIT} de{' '}
                  {formatNumber(notes.length)} notas. O arquivo MIDI leva todas.
                </p>
              )}
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}

function PianoRoll({ notes, duration }: { notes: Note[]; duration: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const wrapper = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);

  useEffect(() => {
    const el = wrapper.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.max(240, Math.floor(entry.contentRect.width))),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const height = 260;
    const dpr = window.devicePixelRatio || 1;
    el.width = width * dpr;
    el.height = height * dpr;
    el.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const styles = getComputedStyle(el);
    const color = (name: string, fallback: string) =>
      styles.getPropertyValue(name).trim() || fallback;
    const line = color('--color-line', '#2a2a44');
    const muted = color('--color-muted', '#8a8fa3');
    const cyan = color('--color-cyan', '#00f0f9');
    const purple = color('--color-purple', '#a955ff');

    let lo = 127;
    let hi = 0;
    for (const n of notes) {
      lo = Math.min(lo, n.midi);
      hi = Math.max(hi, n.midi);
    }
    lo -= 2;
    hi += 2;
    const left = 44;
    const rows = hi - lo + 1;
    const rowH = height / rows;
    const total = notes.reduce(
      (max, n) => Math.max(max, n.start + n.duration),
      duration || 1,
    );
    const x = (t: number) => left + (t / total) * (width - left - 4);

    ctx.clearRect(0, 0, width, height);
    ctx.font = '10px ui-monospace, monospace';
    ctx.textBaseline = 'middle';
    for (let m = lo; m <= hi; m++) {
      const y = height - (m - lo + 1) * rowH;
      const pc = ((m % 12) + 12) % 12;
      if ([1, 3, 6, 8, 10].includes(pc)) {
        ctx.fillStyle = 'rgba(255,255,255,0.03)';
        ctx.fillRect(left, y, width - left, rowH);
      }
      if (pc === 0) {
        ctx.strokeStyle = line;
        ctx.beginPath();
        ctx.moveTo(left, y + rowH);
        ctx.lineTo(width, y + rowH);
        ctx.stroke();
        ctx.fillStyle = muted;
        ctx.fillText(noteName(m).split(' ')[0], 2, y + rowH / 2);
      }
    }
    const gradient = ctx.createLinearGradient(left, 0, width, 0);
    gradient.addColorStop(0, cyan);
    gradient.addColorStop(1, purple);
    for (const n of notes) {
      const y = height - (n.midi - lo + 1) * rowH;
      ctx.globalAlpha = 0.45 + 0.55 * (n.velocity / 127);
      ctx.fillStyle = gradient;
      ctx.fillRect(
        x(n.start),
        y + 1,
        Math.max(2, x(n.start + n.duration) - x(n.start)),
        Math.max(2, rowH - 2),
      );
    }
    ctx.globalAlpha = 1;
  }, [notes, duration, width]);

  return (
    <div ref={wrapper} className="mt-4 w-full">
      <canvas
        ref={canvas}
        className="block w-full rounded-xl border border-line bg-bg"
        role="img"
        aria-label={`Rolo de piano com ${notes.length} notas ao longo do tempo`}
      />
    </div>
  );
}
