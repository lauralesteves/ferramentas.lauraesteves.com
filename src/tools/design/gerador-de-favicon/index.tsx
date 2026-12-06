import { zipSync } from 'fflate';
import { useEffect, useId, useState } from 'react';
import {
  CopyButton,
  Field,
  FileDrop,
  Panel,
  Segmented,
} from '../../../components/ui';
import { downloadBlob } from '../../../lib/download';
import {
  encodeIco,
  graphemes,
  htmlSnippet,
  ICO_SIZES,
  PNG_FILES,
  type Shape,
  webManifest,
} from './lib';
import {
  canvasToPng,
  type Design,
  drawFavicon,
  ensureFont,
  type Fit,
  type FontChoice,
  type Mode,
} from './render';

const MODES: { value: Mode; label: string }[] = [
  { value: 'texto', label: 'Letras' },
  { value: 'emoji', label: 'Emoji' },
  { value: 'imagem', label: 'Imagem' },
];

const SHAPES: { value: Shape; label: string }[] = [
  { value: 'quadrado', label: 'Quadrado' },
  { value: 'arredondado', label: 'Arredondado' },
  { value: 'circulo', label: 'Círculo' },
];

const FONTS: { value: FontChoice; label: string }[] = [
  { value: 'sans', label: 'Sem serifa' },
  { value: 'titulo', label: 'Geométrica' },
  { value: 'serif', label: 'Com serifa' },
  { value: 'mono', label: 'Monoespaçada' },
];

const FITS: { value: Fit; label: string }[] = [
  { value: 'cover', label: 'Preencher' },
  { value: 'contain', label: 'Caber inteira' },
];

const EMOJI_SUGGESTIONS = [
  '🚀',
  '☕',
  '🌱',
  '🎨',
  '📚',
  '🐱',
  '⚡',
  '💜',
  '🍕',
  '🎧',
];

/** Tamanhos mostrados na prévia. */
const PREVIEW_SIZES = [16, 32, 48, 180];

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Imagem inválida'));
    };
    img.src = url;
  });
}

export default function GeradorDeFavicon() {
  const id = useId();
  const [design, setDesign] = useState<Design>({
    mode: 'texto',
    text: 'LE',
    emoji: '🚀',
    font: 'titulo',
    bold: true,
    textColor: '#0f0f1a',
    background: '#00f0f9',
    transparent: false,
    shape: 'arredondado',
    scale: 0.62,
    image: null,
    fit: 'cover',
  });
  const [imageName, setImageName] = useState('');
  const [imageError, setImageError] = useState('');
  const [appName, setAppName] = useState('Meu site');
  const [themeColor, setThemeColor] = useState('#0f0f1a');
  const [previews, setPreviews] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);

  const set = (patch: Partial<Design>) =>
    setDesign((d) => ({ ...d, ...patch }));

  // Redesenha a prévia (com um pequeno atraso para não travar ao arrastar).
  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(async () => {
      await ensureFont(design);
      if (cancelled) return;
      const canvas = document.createElement('canvas');
      const next: Record<number, string> = {};
      for (const size of PREVIEW_SIZES) {
        drawFavicon(canvas, design, size, size === 180);
        next[size] = canvas.toDataURL('image/png');
      }
      drawFavicon(canvas, design, 256);
      next[256] = canvas.toDataURL('image/png');
      setPreviews(next);
    }, 60);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [design]);

  const onFiles = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    try {
      const img = await loadImage(file);
      if (design.image) URL.revokeObjectURL(design.image.src);
      setImageName(file.name);
      setImageError('');
      set({ image: img, mode: 'imagem', scale: 1 });
    } catch {
      setImageError(
        'Não consegui abrir esse arquivo. Use PNG, JPG, SVG, WebP ou GIF.',
      );
    }
  };

  const manifest = webManifest({
    name: appName,
    shortName: '',
    themeColor,
    backgroundColor: design.transparent ? '#ffffff' : design.background,
  });
  const snippet = htmlSnippet(themeColor);
  const empty =
    (design.mode === 'texto' && !design.text.trim()) ||
    (design.mode === 'emoji' && !design.emoji.trim()) ||
    (design.mode === 'imagem' && !design.image);

  const downloadZip = async () => {
    setBusy(true);
    try {
      await ensureFont(design);
      const canvas = document.createElement('canvas');
      const files: Record<string, Uint8Array> = {};
      const pngBySize = new Map<number, Uint8Array>();
      for (const f of PNG_FILES) {
        drawFavicon(canvas, design, f.size, f.name === 'apple-touch-icon.png');
        const png = await canvasToPng(canvas);
        files[f.name] = png;
        if (f.name !== 'apple-touch-icon.png') pngBySize.set(f.size, png);
      }
      files['favicon.ico'] = encodeIco(
        ICO_SIZES.map((size) => ({
          size,
          png: pngBySize.get(size) ?? new Uint8Array(),
        })),
      );
      const encoder = new TextEncoder();
      files['site.webmanifest'] = encoder.encode(manifest);
      files['favicon.html'] = encoder.encode(`${snippet}\n`);
      const zip = zipSync(files, { level: 6 });
      downloadBlob(
        new Blob([zip as BlobPart], { type: 'application/zip' }),
        'favicon.zip',
      );
    } finally {
      setBusy(false);
    }
  };

  const downloadOne = async (name: string, size: number) => {
    const canvas = document.createElement('canvas');
    await ensureFont(design);
    drawFavicon(canvas, design, size, name === 'apple-touch-icon.png');
    const png = await canvasToPng(canvas);
    downloadBlob(new Blob([png as BlobPart], { type: 'image/png' }), name);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-4">
        <Panel title="Origem">
          <div className="flex flex-col gap-4">
            <Segmented
              label="Origem do ícone"
              value={design.mode}
              options={MODES}
              onChange={(mode) => set({ mode })}
            />

            {design.mode === 'texto' && (
              <>
                <Field label="Letras (até 3)" htmlFor={`${id}-text`}>
                  <input
                    id={`${id}-text`}
                    className="input text-lg"
                    value={design.text}
                    onChange={(e) =>
                      set({ text: graphemes(e.target.value, 3) })
                    }
                  />
                </Field>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Fonte" htmlFor={`${id}-font`}>
                    <select
                      id={`${id}-font`}
                      className="input"
                      value={design.font}
                      onChange={(e) =>
                        set({ font: e.target.value as FontChoice })
                      }
                    >
                      {FONTS.map((f) => (
                        <option key={f.value} value={f.value}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Cor das letras" htmlFor={`${id}-color`}>
                    <div className="flex items-center gap-3">
                      <input
                        id={`${id}-color`}
                        type="color"
                        className="h-11 w-14 cursor-pointer rounded-lg border border-line bg-bg p-1"
                        value={design.textColor}
                        onChange={(e) => set({ textColor: e.target.value })}
                      />
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={design.bold}
                          onChange={(e) => set({ bold: e.target.checked })}
                        />
                        Negrito
                      </label>
                    </div>
                  </Field>
                </div>
              </>
            )}

            {design.mode === 'emoji' && (
              <>
                <Field
                  label="Emoji"
                  htmlFor={`${id}-emoji`}
                  hint="Cole ou digite um emoji. A aparência muda conforme o sistema."
                >
                  <input
                    id={`${id}-emoji`}
                    className="input text-2xl"
                    value={design.emoji}
                    onChange={(e) =>
                      set({ emoji: graphemes(e.target.value, 1) })
                    }
                  />
                </Field>
                <div className="flex flex-wrap gap-1">
                  {EMOJI_SUGGESTIONS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      className="btn btn-ghost !min-h-10 !px-2 text-xl"
                      aria-label={`Usar ${emoji}`}
                      onClick={() => set({ emoji })}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </>
            )}

            {design.mode === 'imagem' && (
              <>
                <FileDrop
                  accept="image/*"
                  onFiles={onFiles}
                  label={
                    imageName
                      ? `Trocar imagem (${imageName})`
                      : 'Solte uma imagem ou clique para escolher'
                  }
                  hint="PNG, JPG, SVG ou WebP. Quadrada e com pelo menos 512 px fica melhor."
                />
                {imageError && (
                  <p role="alert" className="text-sm text-danger">
                    {imageError}
                  </p>
                )}
                <div className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium text-text">Encaixe</span>
                  <Segmented
                    label="Encaixe da imagem"
                    value={design.fit}
                    options={FITS}
                    onChange={(fit) => set({ fit })}
                  />
                </div>
              </>
            )}

            <Field
              label={`Tamanho do conteúdo: ${Math.round(design.scale * 100)}%`}
              htmlFor={`${id}-scale`}
            >
              <input
                id={`${id}-scale`}
                type="range"
                min={30}
                max={100}
                value={Math.round(design.scale * 100)}
                onChange={(e) => set({ scale: Number(e.target.value) / 100 })}
              />
            </Field>
          </div>
        </Panel>

        <Panel title="Fundo e forma">
          <div className="flex flex-col gap-4">
            <Segmented
              label="Forma"
              value={design.shape}
              options={SHAPES}
              onChange={(shape) => set({ shape })}
            />
            <div className="flex flex-wrap items-center gap-4">
              <Field label="Cor de fundo" htmlFor={`${id}-bg`}>
                <input
                  id={`${id}-bg`}
                  type="color"
                  className="h-11 w-14 cursor-pointer rounded-lg border border-line bg-bg p-1 disabled:opacity-40"
                  value={design.background}
                  disabled={design.transparent}
                  onChange={(e) => set({ background: e.target.value })}
                />
              </Field>
              <label className="flex items-center gap-2 self-end pb-3 text-sm">
                <input
                  type="checkbox"
                  checked={design.transparent}
                  onChange={(e) => set({ transparent: e.target.checked })}
                />
                Fundo transparente
              </label>
            </div>
            {design.transparent && (
              <p className="text-xs text-muted">
                O apple-touch-icon sai com fundo branco: o iOS não aceita
                transparência.
              </p>
            )}
          </div>
        </Panel>

        <Panel title="App (site.webmanifest)">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Nome do site" htmlFor={`${id}-app`}>
              <input
                id={`${id}-app`}
                className="input"
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
              />
            </Field>
            <Field label="Cor do tema" htmlFor={`${id}-theme`}>
              <input
                id={`${id}-theme`}
                type="color"
                className="h-11 w-14 cursor-pointer rounded-lg border border-line bg-bg p-1"
                value={themeColor}
                onChange={(e) => setThemeColor(e.target.value)}
              />
            </Field>
          </div>
        </Panel>
      </div>

      <div className="flex flex-col gap-4">
        <Panel title="Prévia">
          <div className="flex flex-col gap-4" aria-live="polite">
            <div className="overflow-hidden rounded-xl border border-line">
              <div className="flex items-center gap-2 bg-surface-2 px-3 pt-2">
                <div className="flex max-w-56 items-center gap-2 rounded-t-lg bg-bg px-3 py-2 text-sm">
                  {previews[32] && (
                    <img src={previews[32]} alt="" width={16} height={16} />
                  )}
                  <span className="truncate">{appName || 'Meu site'}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 bg-[#f1f3f4] px-3 pt-2">
                <div className="flex max-w-56 items-center gap-2 rounded-t-lg bg-white px-3 py-2 text-sm text-[#202124]">
                  {previews[32] && (
                    <img src={previews[32]} alt="" width={16} height={16} />
                  )}
                  <span className="truncate">{appName || 'Meu site'}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-end justify-center gap-6 rounded-xl border border-line bg-bg p-4">
              {previews[256] && (
                <img
                  src={previews[256]}
                  alt="Prévia do favicon em tamanho grande"
                  width={128}
                  height={128}
                  className="rounded-sm"
                />
              )}
              {PREVIEW_SIZES.map((size) =>
                previews[size] ? (
                  <figure
                    key={size}
                    className="m-0 flex flex-col items-center gap-1"
                  >
                    <img
                      src={previews[size]}
                      alt={`Favicon em ${size}×${size}`}
                      width={Math.min(size, 64)}
                      height={Math.min(size, 64)}
                      style={{
                        imageRendering: size <= 32 ? 'pixelated' : 'auto',
                      }}
                    />
                    <figcaption className="text-xs text-muted">
                      {size}px
                    </figcaption>
                  </figure>
                ) : null,
              )}
            </div>

            <button
              type="button"
              className="btn btn-primary"
              disabled={empty || busy}
              onClick={downloadZip}
            >
              {busy ? 'Gerando…' : 'Baixar tudo (.zip)'}
            </button>
          </div>
        </Panel>

        <Panel title="Arquivos">
          <ul className="flex flex-col divide-y divide-line text-sm">
            <li className="flex items-center justify-between gap-2 py-2">
              <span>
                <span className="font-mono">favicon.ico</span>
                <span className="block text-xs text-muted">
                  16, 32 e 48 px num arquivo só
                </span>
              </span>
            </li>
            {PNG_FILES.map((f) => (
              <li
                key={f.name}
                className="flex items-center justify-between gap-2 py-2"
              >
                <span>
                  <span className="font-mono">{f.name}</span>
                  <span className="block text-xs text-muted">{f.purpose}</span>
                </span>
                <button
                  type="button"
                  className="btn btn-ghost !min-h-9 !px-3 text-sm"
                  disabled={empty}
                  onClick={() => downloadOne(f.name, f.size)}
                  aria-label={`Baixar ${f.name}`}
                >
                  Baixar
                </button>
              </li>
            ))}
            <li className="py-2">
              <span className="font-mono">site.webmanifest</span>
              <span className="block text-xs text-muted">
                Nome, ícones e cores para Android e PWA
              </span>
            </li>
          </ul>
        </Panel>

        <Panel
          title={'Cole no <head>'}
          actions={<CopyButton value={snippet} />}
        >
          <pre className="overflow-x-auto rounded-xl border border-line bg-bg p-3 font-mono text-xs text-text">
            <code>{snippet}</code>
          </pre>
          <p className="mt-2 text-xs text-muted">
            Coloque os arquivos na raiz do site (a mesma pasta do index.html).
          </p>
        </Panel>
      </div>
    </div>
  );
}
