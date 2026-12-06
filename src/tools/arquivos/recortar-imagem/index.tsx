import {
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { Field, FileDrop, Panel } from '../../../components/ui';
import { downloadBlob } from '../../../lib/download';
import { formatBytes } from '../../../lib/format';
import {
  type DecodedImage,
  decodeImage,
  renderImage,
} from '../_shared/img-canvas';
import {
  MIME_EXT,
  mimeForOriginal,
  supportsQuality,
  withSuffix,
} from '../_shared/img-core';
import {
  ColorField,
  checkerStyle,
  dims,
  ErrorNote,
  type FormatChoice,
  FormatField,
  QualityField,
  Spinner,
} from '../_shared/img-ui';
import {
  ASPECT_PRESETS,
  clampRect,
  fitAspect,
  HANDLES,
  type Handle,
  moveRect,
  type Rect,
  rectFromPoints,
  resizeRect,
  setDimension,
} from './crop';

interface Source {
  file: File;
  url: string;
  image: DecodedImage;
}

interface Output {
  blob: Blob;
  url: string;
  width: number;
  height: number;
}

type Drag =
  | {
      mode: 'move' | 'resize';
      handle?: Handle;
      start: Rect;
      px: number;
      py: number;
    }
  | { mode: 'draw'; ax: number; ay: number };

const CURSOR: Record<Handle, string> = {
  n: 'cursor-ns-resize',
  s: 'cursor-ns-resize',
  e: 'cursor-ew-resize',
  w: 'cursor-ew-resize',
  ne: 'cursor-nesw-resize',
  sw: 'cursor-nesw-resize',
  nw: 'cursor-nwse-resize',
  se: 'cursor-nwse-resize',
};

const HANDLE_POS: Record<Handle, string> = {
  nw: 'left-0 top-0',
  n: 'left-1/2 top-0',
  ne: 'left-full top-0',
  e: 'left-full top-1/2',
  se: 'left-full top-full',
  s: 'left-1/2 top-full',
  sw: 'left-0 top-full',
  w: 'left-0 top-1/2',
};

const HANDLE_LABEL: Record<Handle, string> = {
  n: 'cima',
  s: 'baixo',
  e: 'direita',
  w: 'esquerda',
  ne: 'canto superior direito',
  nw: 'canto superior esquerdo',
  se: 'canto inferior direito',
  sw: 'canto inferior esquerdo',
};

export default function RecortarImagem() {
  const id = useId();
  const [source, setSource] = useState<Source | null>(null);
  const [loadError, setLoadError] = useState('');
  const [rect, setRect] = useState<Rect>({ x: 0, y: 0, width: 1, height: 1 });
  const [presetId, setPresetId] = useState('livre');
  const [format, setFormat] = useState<FormatChoice>('original');
  const [quality, setQuality] = useState(92);
  const [background, setBackground] = useState('#ffffff');
  const [output, setOutput] = useState<Output | null>(null);
  const [rendering, setRendering] = useState(false);
  const [renderError, setRenderError] = useState('');
  const [scale, setScale] = useState(1);

  const stageRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const drag = useRef<Drag | null>(null);
  const sourceRef = useRef(source);
  sourceRef.current = source;
  const outputRef = useRef(output);
  outputRef.current = output;

  const ratio = ASPECT_PRESETS.find((p) => p.id === presetId)?.ratio ?? null;
  const W = source?.image.width ?? 1;
  const H = source?.image.height ?? 1;
  const type =
    format === 'original' ? mimeForOriginal(source?.file.type ?? '') : format;

  useEffect(
    () => () => {
      const s = sourceRef.current;
      if (s) {
        URL.revokeObjectURL(s.url);
        s.image.close();
      }
      if (outputRef.current) URL.revokeObjectURL(outputRef.current.url);
    },
    [],
  );

  // Mede a escala de exibição (px na tela ÷ px da imagem).
  useEffect(() => {
    const img = imgRef.current;
    if (!img || !source) return;
    const measure = () => setScale(img.clientWidth / source.image.width || 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(img);
    return () => observer.disconnect();
  }, [source]);

  // Gera o recorte (com um pequeno atraso enquanto a seleção muda).
  useEffect(() => {
    if (!source) return;
    let cancelled = false;
    setRendering(true);
    const timer = setTimeout(async () => {
      try {
        const blob = await renderImage(source.image, {
          width: rect.width,
          height: rect.height,
          crop: rect,
          type,
          quality: quality / 100,
          background: type === 'image/jpeg' ? background : null,
        });
        if (cancelled) return;
        const url = URL.createObjectURL(blob);
        setOutput((prev) => {
          if (prev) URL.revokeObjectURL(prev.url);
          return { blob, url, width: rect.width, height: rect.height };
        });
        setRenderError('');
      } catch (e) {
        if (!cancelled)
          setRenderError(e instanceof Error ? e.message : 'Falha ao recortar.');
      } finally {
        if (!cancelled) setRendering(false);
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [source, rect, type, quality, background]);

  const open = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setLoadError('');
    try {
      const image = await decodeImage(file);
      if (source) {
        URL.revokeObjectURL(source.url);
        source.image.close();
      }
      setSource({ file, url: URL.createObjectURL(file), image });
      setRect(fitAspect(image.width, image.height, ratio));
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Imagem inválida.');
    }
  };

  const toImage = (clientX: number, clientY: number) => {
    const box = stageRef.current?.getBoundingClientRect();
    if (!box) return { x: 0, y: 0 };
    return { x: (clientX - box.left) / scale, y: (clientY - box.top) / scale };
  };

  const begin = (e: PointerEvent, next: Drag) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    stageRef.current?.setPointerCapture(e.pointerId);
    drag.current = next;
  };

  const onMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    if (d.mode === 'draw') {
      const p = toImage(e.clientX, e.clientY);
      setRect(rectFromPoints(d.ax, d.ay, p.x, p.y, W, H, ratio));
      return;
    }
    const dx = (e.clientX - d.px) / scale;
    const dy = (e.clientY - d.py) / scale;
    setRect(
      d.mode === 'move'
        ? moveRect(d.start, dx, dy, W, H)
        : resizeRect(d.start, d.handle ?? 'se', dx, dy, W, H, ratio),
    );
  };

  const end = (e: PointerEvent) => {
    if (!drag.current) return;
    drag.current = null;
    stageRef.current?.releasePointerCapture(e.pointerId);
  };

  const onKey = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 1;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const delta = moves[e.key];
    if (!delta) return;
    e.preventDefault();
    setRect((r) =>
      e.altKey
        ? resizeRect(r, 'se', delta[0], delta[1], W, H, ratio)
        : moveRect(r, delta[0], delta[1], W, H),
    );
  };

  const choosePreset = (next: string) => {
    setPresetId(next);
    const r = ASPECT_PRESETS.find((p) => p.id === next)?.ratio ?? null;
    if (r) setRect(fitAspect(W, H, r));
  };

  const numberField = (
    key: keyof Rect,
    label: string,
    onValue: (n: number) => Rect,
  ) => (
    <Field label={label} htmlFor={`${id}-${key}`}>
      <input
        id={`${id}-${key}`}
        className="input font-mono"
        type="number"
        inputMode="numeric"
        min={key === 'x' || key === 'y' ? 0 : 1}
        max={key === 'x' || key === 'width' ? W : H}
        value={rect[key]}
        onChange={(e) => {
          const n = Number(e.target.value);
          if (e.target.value !== '' && Number.isFinite(n)) setRect(onValue(n));
        }}
      />
    </Field>
  );

  if (!source) {
    return (
      <div className="flex flex-col gap-4">
        <Panel title="Imagem">
          <FileDrop
            accept="image/*"
            onFiles={open}
            label="Solte a imagem aqui"
            hint="Ou clique para escolher. JPG, PNG, WebP, GIF, AVIF…"
          />
        </Panel>
        {loadError && <ErrorNote>{loadError}</ErrorNote>}
      </div>
    );
  }

  const s = scale;
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
      <Panel
        title="Seleção"
        actions={
          <span className="font-mono text-sm text-muted">
            {dims(rect.width, rect.height)}
          </span>
        }
      >
        <div
          ref={stageRef}
          className="relative mx-auto w-fit max-w-full touch-none select-none"
          style={checkerStyle}
          onPointerDown={(e) => {
            const p = toImage(e.clientX, e.clientY);
            begin(e, { mode: 'draw', ax: p.x, ay: p.y });
          }}
          onPointerMove={onMove}
          onPointerUp={end}
          onPointerCancel={end}
        >
          <img
            ref={imgRef}
            src={source.url}
            alt={`Imagem para recortar: ${source.file.name}`}
            draggable={false}
            className="pointer-events-none block max-h-[70vh] max-w-full"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <div
              className="absolute"
              style={{
                left: rect.x * s,
                top: rect.y * s,
                width: rect.width * s,
                height: rect.height * s,
                boxShadow: '0 0 0 9999px rgb(15 15 26 / 0.65)',
              }}
            />
          </div>
          <div
            role="application"
            aria-roledescription="área de recorte"
            // biome-ignore lint/a11y/noNoninteractiveTabindex: a seleção recebe foco para ser movida e redimensionada pelo teclado
            tabIndex={0}
            aria-label={`Área de recorte: ${rect.width} por ${rect.height} pixels, na posição ${rect.x}, ${rect.y}. Setas movem; Shift move 10 px; Alt muda o tamanho.`}
            onKeyDown={onKey}
            onPointerDown={(e) =>
              begin(e, {
                mode: 'move',
                start: rect,
                px: e.clientX,
                py: e.clientY,
              })
            }
            className="absolute cursor-move border-2 border-cyan focus-visible:outline-offset-4"
            style={{
              left: rect.x * s,
              top: rect.y * s,
              width: rect.width * s,
              height: rect.height * s,
            }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3"
            >
              {Array.from({ length: 9 }, (_, i) => (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: grade fixa de terços
                  key={i}
                  className="border border-white/15"
                />
              ))}
            </div>
            {HANDLES.map((handle) => (
              <span
                key={handle}
                aria-hidden="true"
                title={`Alça: ${HANDLE_LABEL[handle]}`}
                onPointerDown={(e) =>
                  begin(e, {
                    mode: 'resize',
                    handle,
                    start: rect,
                    px: e.clientX,
                    py: e.clientY,
                  })
                }
                className={`absolute flex size-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center pointer-coarse:size-10 ${HANDLE_POS[handle]} ${CURSOR[handle]}`}
              >
                <span className="size-3 rounded-sm border border-bg bg-cyan shadow" />
              </span>
            ))}
          </div>
        </div>
        <p className="mt-3 text-xs text-muted">
          Arraste a seleção para mover, puxe as alças para mudar o tamanho ou
          desenhe uma área nova fora dela. No teclado: setas movem, Shift
          acelera e Alt + setas redimensiona.
        </p>
      </Panel>

      <div className="flex flex-col gap-4">
        <Panel title="Recorte">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <span
                aria-hidden="true"
                className="text-sm font-medium text-text"
              >
                Proporção
              </span>
              <fieldset className="m-0 flex flex-wrap gap-1 rounded-xl border border-line bg-bg p-1">
                <legend className="sr-only">Proporção</legend>
                {ASPECT_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={presetId === preset.id}
                    onClick={() => choosePreset(preset.id)}
                    className={`cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                      presetId === preset.id
                        ? 'bg-surface-2 text-cyan'
                        : 'text-muted hover:text-text'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </fieldset>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {numberField('x', 'X (px)', (n) =>
                clampRect({ ...rect, x: n }, W, H),
              )}
              {numberField('y', 'Y (px)', (n) =>
                clampRect({ ...rect, y: n }, W, H),
              )}
              {numberField('width', 'Largura (px)', (n) =>
                setDimension(rect, 'width', n, W, H, ratio),
              )}
              {numberField('height', 'Altura (px)', (n) =>
                setDimension(rect, 'height', n, W, H, ratio),
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-ghost !min-h-9 text-sm"
                onClick={() => setRect(fitAspect(W, H, ratio))}
              >
                {ratio ? 'Maior área possível' : 'Selecionar tudo'}
              </button>
              <button
                type="button"
                className="btn btn-ghost !min-h-9 text-sm"
                onClick={() => {
                  URL.revokeObjectURL(source.url);
                  source.image.close();
                  setSource(null);
                  if (output) URL.revokeObjectURL(output.url);
                  setOutput(null);
                }}
              >
                Trocar imagem
              </button>
            </div>
            <p className="text-xs text-muted">
              Original: {source.file.name} · {dims(W, H)} ·{' '}
              {formatBytes(source.file.size)}
            </p>
            <FormatField value={format} onChange={setFormat} />
            {supportsQuality(type) && (
              <QualityField value={quality} onChange={setQuality} />
            )}
            {type === 'image/jpeg' && (
              <ColorField
                label="Fundo para transparência"
                value={background}
                onChange={setBackground}
              />
            )}
          </div>
        </Panel>

        <Panel title="Resultado">
          <div className="flex flex-col gap-3" aria-live="polite">
            <div
              className="flex h-48 items-center justify-center overflow-hidden rounded-xl border border-line"
              style={checkerStyle}
            >
              {output ? (
                <img
                  src={output.url}
                  alt="Prévia do recorte"
                  className={`max-h-full max-w-full object-contain ${rendering ? 'opacity-60' : ''}`}
                />
              ) : (
                <Spinner />
              )}
            </div>
            {renderError ? (
              <ErrorNote>{renderError}</ErrorNote>
            ) : (
              output && (
                <p className="text-sm text-muted">
                  {dims(output.width, output.height)} ·{' '}
                  {formatBytes(output.blob.size)}
                  {rendering && ' · atualizando…'}
                </p>
              )
            )}
            <button
              type="button"
              className="btn btn-primary"
              disabled={!output || rendering || Boolean(renderError)}
              onClick={() =>
                output &&
                downloadBlob(
                  output.blob,
                  withSuffix(source.file.name, '-recortada', MIME_EXT[type]),
                )
              }
            >
              Baixar recorte
            </button>
          </div>
        </Panel>
      </div>
    </div>
  );
}
