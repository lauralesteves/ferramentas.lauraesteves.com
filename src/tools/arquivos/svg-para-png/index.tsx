import { useEffect, useId, useRef, useState } from 'react';
import { Field, FileDrop, Panel, Segmented } from '../../../components/ui';
import { downloadBlob } from '../../../lib/download';
import { formatBytes, formatNumber, parseNumber } from '../../../lib/format';
import { decodeImage, renderImage } from '../_shared/img-canvas';
import {
  linkedDimension,
  replaceExtension,
  validateDims,
} from '../_shared/img-core';
import {
  ColorField,
  checkerStyle,
  dims,
  ErrorNote,
  Spinner,
} from '../_shared/img-ui';
import { looksLikeSvg, parseSvgSize, prepareSvg } from './svg';

type Origin = 'file' | 'code';
type SizeMode = 'scale' | 'pixels';

const SCALES = [1, 2, 3, 4];

const SAMPLE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs>
    <linearGradient id="g" x1="0" x2="1">
      <stop offset="0" stop-color="#00f0f9"/>
      <stop offset="1" stop-color="#a955ff"/>
    </linearGradient>
  </defs>
  <circle cx="32" cy="32" r="28" fill="url(#g)"/>
</svg>`;

interface Output {
  blob: Blob;
  url: string;
  width: number;
  height: number;
}

export default function SvgParaPng() {
  const id = useId();
  const [origin, setOrigin] = useState<Origin>('file');
  const [fileName, setFileName] = useState('');
  const [fileText, setFileText] = useState('');
  const [code, setCode] = useState(SAMPLE);
  const [mode, setMode] = useState<SizeMode>('scale');
  const [scale, setScale] = useState('2');
  const [width, setWidth] = useState('');
  const [height, setHeight] = useState('');
  const [keepRatio, setKeepRatio] = useState(true);
  const [transparent, setTransparent] = useState(true);
  const [background, setBackground] = useState('#ffffff');
  const [output, setOutput] = useState<Output | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const outputRef = useRef(output);
  outputRef.current = output;

  const text = origin === 'file' ? fileText : code;
  const valid = text.trim() !== '' && looksLikeSvg(text);
  const natural = valid ? parseSvgSize(text) : null;

  let target: { width: number; height: number } | null = null;
  if (natural) {
    if (mode === 'scale') {
      const s = parseNumber(scale);
      target =
        s > 0
          ? {
              width: Math.max(1, Math.round(natural.width * s)),
              height: Math.max(1, Math.round(natural.height * s)),
            }
          : null;
    } else {
      const w = parseNumber(width);
      const h = parseNumber(height);
      const rw =
        w > 0
          ? w
          : h > 0
            ? (h * natural.width) / natural.height
            : natural.width;
      const rh =
        h > 0
          ? h
          : w > 0
            ? (w * natural.height) / natural.width
            : natural.height;
      target = { width: Math.round(rw), height: Math.round(rh) };
    }
  }
  const sizeProblem = target ? validateDims(target.width, target.height) : null;
  const bg = transparent ? null : background;

  useEffect(
    () => () => {
      if (outputRef.current) URL.revokeObjectURL(outputRef.current.url);
    },
    [],
  );

  const tw = target?.width ?? 0;
  const th = target?.height ?? 0;
  useEffect(() => {
    if (!valid || !tw || !th || sizeProblem) return;
    let cancelled = false;
    setBusy(true);
    const timer = setTimeout(async () => {
      try {
        const svg = prepareSvg(text, tw, th);
        const image = await decodeImage(
          new Blob([svg], { type: 'image/svg+xml' }),
        );
        try {
          const blob = await renderImage(image, {
            width: tw,
            height: th,
            type: 'image/png',
            background: bg,
          });
          if (cancelled) return;
          const url = URL.createObjectURL(blob);
          setOutput((prev) => {
            if (prev) URL.revokeObjectURL(prev.url);
            return { blob, url, width: tw, height: th };
          });
          setError('');
        } finally {
          image.close();
        }
      } catch {
        if (!cancelled)
          setError(
            'Não foi possível desenhar este SVG. Confira se o código está completo e válido.',
          );
      } finally {
        if (!cancelled) setBusy(false);
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [text, valid, tw, th, sizeProblem, bg]);

  const openFile = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setFileName(file.name);
    setFileText(await file.text());
  };

  const linked = (changed: 'width' | 'height', value: string) => {
    if (changed === 'width') setWidth(value);
    else setHeight(value);
    if (!keepRatio || !natural) return;
    const other = linkedDimension(
      natural.width,
      natural.height,
      changed,
      parseNumber(value),
    );
    const t = Number.isNaN(other) ? '' : String(other);
    if (changed === 'width') setHeight(t);
    else setWidth(t);
  };

  const outName = replaceExtension(fileName || 'imagem.svg', 'png');
  const showInvalid = text.trim() !== '' && !valid;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
      <div className="flex flex-col gap-4">
        <Panel title="SVG">
          <div className="flex flex-col gap-4">
            <Segmented
              label="Origem do SVG"
              value={origin}
              onChange={setOrigin}
              options={[
                { value: 'file', label: 'Arquivo' },
                { value: 'code', label: 'Colar código' },
              ]}
            />
            {origin === 'file' ? (
              <FileDrop
                accept=".svg,image/svg+xml"
                onFiles={openFile}
                label={fileName ? 'Trocar arquivo SVG' : 'Solte o SVG aqui'}
                hint={fileName || 'Ou clique para escolher um arquivo .svg.'}
              />
            ) : (
              <Field label="Código SVG" htmlFor={`${id}-code`}>
                <textarea
                  id={`${id}-code`}
                  className="input font-mono text-xs"
                  spellCheck={false}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
              </Field>
            )}
            {showInvalid && (
              <ErrorNote>
                Isso não parece um SVG: falta a tag &lt;svg&gt; completa.
              </ErrorNote>
            )}
            {natural && (
              <p className="text-sm text-muted">
                Tamanho natural: {formatNumber(natural.width)} ×{' '}
                {formatNumber(natural.height)} px
              </p>
            )}
          </div>
        </Panel>
        <Panel title="Tamanho e fundo">
          <div className="flex flex-col gap-4">
            <Segmented
              label="Como definir o tamanho"
              value={mode}
              onChange={setMode}
              options={[
                { value: 'scale', label: 'Escala' },
                { value: 'pixels', label: 'Largura e altura' },
              ]}
            />
            {mode === 'scale' ? (
              <>
                <Field
                  label="Escala (×)"
                  htmlFor={`${id}-scale`}
                  hint="Use 2× ou 3× para telas de alta densidade."
                >
                  <input
                    id={`${id}-scale`}
                    className="input"
                    inputMode="decimal"
                    value={scale}
                    onChange={(e) => setScale(e.target.value)}
                  />
                </Field>
                <div className="flex flex-wrap gap-2">
                  {SCALES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      className="btn btn-ghost !min-h-9 !px-3 text-sm"
                      aria-pressed={parseNumber(scale) === s}
                      onClick={() => setScale(String(s))}
                    >
                      {s}×
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Largura (px)" htmlFor={`${id}-w`}>
                    <input
                      id={`${id}-w`}
                      className="input"
                      inputMode="numeric"
                      placeholder={
                        natural ? String(Math.round(natural.width)) : 'auto'
                      }
                      value={width}
                      onChange={(e) => linked('width', e.target.value)}
                    />
                  </Field>
                  <Field label="Altura (px)" htmlFor={`${id}-h`}>
                    <input
                      id={`${id}-h`}
                      className="input"
                      inputMode="numeric"
                      placeholder={
                        natural ? String(Math.round(natural.height)) : 'auto'
                      }
                      value={height}
                      onChange={(e) => linked('height', e.target.value)}
                    />
                  </Field>
                </div>
                <label className="flex items-center gap-2 text-sm text-text">
                  <input
                    type="checkbox"
                    checked={keepRatio}
                    onChange={(e) => setKeepRatio(e.target.checked)}
                  />
                  Manter proporção
                </label>
              </>
            )}
            <Segmented
              label="Fundo"
              value={transparent ? 'transparent' : 'color'}
              onChange={(v) => setTransparent(v === 'transparent')}
              options={[
                { value: 'transparent', label: 'Transparente' },
                { value: 'color', label: 'Cor sólida' },
              ]}
            />
            {!transparent && (
              <ColorField
                label="Cor de fundo"
                value={background}
                onChange={setBackground}
              />
            )}
          </div>
        </Panel>
      </div>

      <Panel title="PNG">
        <div className="flex flex-col gap-3" aria-live="polite">
          <div
            className="flex h-72 items-center justify-center overflow-hidden rounded-xl border border-line sm:h-96"
            style={checkerStyle}
          >
            {output && valid ? (
              <img
                src={output.url}
                alt="Prévia do PNG gerado"
                className={`max-h-full max-w-full object-contain ${busy ? 'opacity-60' : ''}`}
              />
            ) : busy ? (
              <Spinner />
            ) : (
              <span className="px-4 text-center text-sm text-muted">
                {origin === 'file'
                  ? 'Escolha um arquivo SVG para ver o PNG.'
                  : 'Cole um código SVG para ver o PNG.'}
              </span>
            )}
          </div>
          {sizeProblem && <ErrorNote>{sizeProblem}</ErrorNote>}
          {error && <ErrorNote>{error}</ErrorNote>}
          {output && valid && !error && !sizeProblem && (
            <p className="text-sm text-muted">
              {dims(output.width, output.height)} ·{' '}
              {formatBytes(output.blob.size)}
              {busy && ' · atualizando…'}
            </p>
          )}
          <button
            type="button"
            className="btn btn-primary self-start"
            disabled={
              !output || !valid || busy || Boolean(error || sizeProblem)
            }
            onClick={() => output && downloadBlob(output.blob, outName)}
          >
            Baixar {outName}
          </button>
          <p className="text-xs text-muted">
            Imagens e fontes externas referenciadas pelo SVG (links http) não
            são carregadas por segurança do navegador. Embuta-as no próprio SVG.
          </p>
        </div>
      </Panel>
    </div>
  );
}
