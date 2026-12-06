/** Peças de interface compartilhadas pelas ferramentas de imagem. */
import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { Field, Segmented } from '../../../components/ui';
import { formatBytes, formatNumber } from '../../../lib/format';
import { MIME_LABEL, normalizeHex, type OutputMime } from './img-core';

/** Fundo xadrez para enxergar transparência. */
export const checkerStyle: CSSProperties = {
  backgroundImage: 'repeating-conic-gradient(#2a2a44 0% 25%, #1a1a2e 0% 50%)',
  backgroundSize: '16px 16px',
};

export const dims = (width: number, height: number) =>
  `${formatNumber(width, 0)} × ${formatNumber(height, 0)} px`;

/** Texto curto de economia: "−42%" (menor) ou "+8%" (maior). */
export function savingsLabel(percent: number): string {
  const value = formatNumber(Math.abs(percent), 1);
  if (Math.abs(percent) < 0.05) return '0%';
  return percent > 0 ? `−${value}%` : `+${value}%`;
}

export function Spinner({ label = 'Processando…' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm text-muted">
      <span
        aria-hidden="true"
        className="size-3.5 animate-spin rounded-full border-2 border-cyan border-t-transparent"
      />
      {label}
    </span>
  );
}

export interface PreviewSide {
  title: string;
  url: string;
  width: number;
  height: number;
  bytes: number;
  extra?: ReactNode;
}

/**
 * Antes e depois lado a lado. No modo 100% as duas janelas rolam juntas,
 * para comparar detalhes de compressão pixel a pixel.
 */
export function ComparePreview({
  before,
  after,
  busy = false,
}: {
  before: PreviewSide;
  after?: PreviewSide | null;
  busy?: boolean;
}) {
  const [zoom, setZoom] = useState<'fit' | 'actual'>('fit');
  const left = useRef<HTMLDivElement>(null);
  const right = useRef<HTMLDivElement>(null);
  const syncing = useRef(false);

  const sync = (from: HTMLDivElement | null, to: HTMLDivElement | null) => {
    if (!from || !to || syncing.current) return;
    syncing.current = true;
    to.scrollLeft = from.scrollLeft;
    to.scrollTop = from.scrollTop;
    requestAnimationFrame(() => {
      syncing.current = false;
    });
  };

  const pane = (
    side: PreviewSide,
    ref: typeof left,
    other: typeof left,
    dim = false,
  ) => (
    <figure className="m-0 flex min-w-0 flex-col gap-2">
      <div
        ref={ref}
        onScroll={() => sync(ref.current, other.current)}
        className={`relative h-64 rounded-xl border border-line sm:h-80 ${
          zoom === 'actual'
            ? 'overflow-auto'
            : 'flex items-center justify-center overflow-hidden'
        }`}
        style={checkerStyle}
      >
        <img
          src={side.url}
          alt={side.title}
          className={`${zoom === 'fit' ? 'max-h-full max-w-full object-contain' : 'block max-w-none'} ${dim ? 'opacity-50' : ''}`}
        />
      </div>
      <figcaption className="text-sm">
        <span className="font-semibold text-text">{side.title}</span>
        <span className="block text-muted">
          {dims(side.width, side.height)} · {formatBytes(side.bytes)}
        </span>
        {side.extra}
      </figcaption>
    </figure>
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented
          label="Zoom da prévia"
          value={zoom}
          onChange={setZoom}
          options={[
            { value: 'fit', label: 'Ajustar' },
            { value: 'actual', label: '100%' },
          ]}
        />
        {busy && <Spinner />}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {pane(before, left, right)}
        {after ? (
          pane(after, right, left, busy)
        ) : (
          <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-line text-sm text-muted sm:h-80">
            {busy ? <Spinner /> : 'O resultado aparece aqui.'}
          </div>
        )}
      </div>
    </div>
  );
}

/** Slider de qualidade de 1 a 100. */
export function QualityField({
  value,
  onChange,
  hint,
}: {
  value: number;
  onChange: (value: number) => void;
  hint?: ReactNode;
}) {
  const id = useId();
  return (
    <Field
      label={
        <span className="flex justify-between">
          <span>Qualidade</span>
          <span className="font-mono text-cyan">{value}%</span>
        </span>
      }
      htmlFor={id}
      hint={
        hint ??
        'Menos qualidade, arquivo menor. Entre 70% e 85% costuma ser o ponto ideal.'
      }
    >
      <input
        id={id}
        type="range"
        min={1}
        max={100}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
      />
    </Field>
  );
}

export type FormatChoice = 'original' | OutputMime;

/** Escolha do formato de saída. */
export function FormatField({
  value,
  onChange,
  allowOriginal = true,
  formats = ['image/jpeg', 'image/png', 'image/webp'],
}: {
  value: FormatChoice;
  onChange: (value: FormatChoice) => void;
  allowOriginal?: boolean;
  formats?: OutputMime[];
}) {
  const id = useId();
  return (
    <Field label="Formato de saída" htmlFor={id}>
      <select
        id={id}
        className="input"
        value={value}
        onChange={(e) => onChange(e.target.value as FormatChoice)}
      >
        {allowOriginal && <option value="original">Mesmo do original</option>}
        {formats.map((mime) => (
          <option key={mime} value={mime}>
            {MIME_LABEL[mime]}
          </option>
        ))}
      </select>
    </Field>
  );
}

/** Seletor de cor com campo hexadecimal. */
export function ColorField({
  label,
  value,
  onChange,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: ReactNode;
}) {
  const id = useId();
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  return (
    <Field label={label} htmlFor={id} hint={hint}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`${label} (seletor)`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-11 w-14 shrink-0 cursor-pointer rounded-lg border border-line bg-bg p-1"
        />
        <input
          id={id}
          className="input font-mono"
          value={text}
          spellCheck={false}
          onChange={(e) => {
            setText(e.target.value);
            const hex = normalizeHex(e.target.value);
            if (hex) onChange(hex);
          }}
          onBlur={() => setText(value)}
        />
      </div>
    </Field>
  );
}

/** Mensagem de erro acessível. */
export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="rounded-xl border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger"
    >
      {children}
    </p>
  );
}
