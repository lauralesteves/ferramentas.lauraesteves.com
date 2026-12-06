import { useId, useState } from 'react';
import { CopyButton, Field, Panel, Segmented } from '../../../components/ui';
import {
  formatHsl,
  hexToRgb,
  parseColor,
  type Rgb,
  randomHex,
  readableOn,
  rgbToHex,
  rgbToHsl,
} from '../_shared/color';
import {
  EXPORT_FORMATS,
  type ExportFormat,
  exportPalette,
  HARMONIES,
  type Harmony,
  palette,
} from './lib';

export default function GeradorDePaletaDeCores() {
  const id = useId();
  const [text, setText] = useState('#00f0f9');
  const [base, setBase] = useState<Rgb>({ r: 0, g: 240, b: 249 });
  const [harmony, setHarmony] = useState<Harmony>('complementar');
  const [format, setFormat] = useState<ExportFormat>('css');
  const [prefix, setPrefix] = useState('cor');

  const update = (value: string) => {
    setText(value);
    const next = parseColor(value);
    if (next) setBase(next);
  };

  const colors = palette(base, harmony);
  const code = exportPalette(colors, format, prefix);
  const invalid = parseColor(text) === null;
  const info = HARMONIES.find((h) => h.value === harmony);

  return (
    <div className="grid gap-4">
      <Panel title="Cor base e harmonia">
        <div className="grid gap-4 md:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
          <Field
            label="Cor base"
            htmlFor={`${id}-base`}
            hint={invalid ? undefined : 'HEX, RGB ou HSL.'}
          >
            <div className="flex gap-2">
              <input
                id={`${id}-base`}
                className="input font-mono"
                value={text}
                spellCheck={false}
                aria-invalid={invalid}
                onChange={(e) => update(e.target.value)}
              />
              <input
                type="color"
                aria-label="Escolher a cor base no seletor do sistema"
                className="h-11 w-14 shrink-0 cursor-pointer rounded-lg border border-line bg-bg p-1"
                value={rgbToHex(base)}
                onChange={(e) => update(e.target.value)}
              />
            </div>
            {invalid && (
              <p role="alert" className="text-xs text-danger">
                Cor inválida. Usando a última válida.
              </p>
            )}
          </Field>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-text">Harmonia</span>
            <Segmented
              label="Harmonia"
              value={harmony}
              options={HARMONIES}
              onChange={setHarmony}
            />
            <p className="text-xs text-muted">{info?.hint}</p>
            {rgbToHsl(base).s < 1 && (
              <p className="text-xs text-amber">
                Cores cinza não têm matiz: só a harmonia monocromática gera
                variações.
              </p>
            )}
          </div>
        </div>
        <button
          type="button"
          className="btn btn-ghost mt-4"
          onClick={() => update(randomHex())}
        >
          Cor base aleatória
        </button>
      </Panel>

      <Panel
        title="Paleta"
        actions={<CopyButton value={colors.join('\n')} label="Copiar HEX" />}
      >
        <ul
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
          aria-live="polite"
        >
          {colors.map((hex) => {
            const rgb = hexToRgb(hex) ?? base;
            return (
              <li
                key={hex}
                className="overflow-hidden rounded-2xl border border-line bg-bg"
              >
                <div
                  className="flex h-28 items-end p-3 font-mono text-sm font-bold"
                  style={{ background: hex, color: readableOn(rgb) }}
                >
                  {hex}
                </div>
                <div className="flex items-center justify-between gap-2 p-2">
                  <span className="truncate font-mono text-xs text-muted">
                    {formatHsl(rgbToHsl(rgb))}
                  </span>
                  <CopyButton value={hex} />
                </div>
              </li>
            );
          })}
        </ul>
      </Panel>

      <Panel
        title="Exportar"
        actions={<CopyButton value={code} label="Copiar código" />}
      >
        <div className="mb-3 flex flex-wrap items-end gap-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-text">Formato</span>
            <Segmented
              label="Formato de exportação"
              value={format}
              options={EXPORT_FORMATS}
              onChange={setFormat}
            />
          </div>
          <Field label="Prefixo dos nomes" htmlFor={`${id}-prefix`}>
            <input
              id={`${id}-prefix`}
              className="input font-mono"
              value={prefix}
              onChange={(e) => setPrefix(e.target.value)}
            />
          </Field>
        </div>
        <pre className="overflow-x-auto rounded-xl border border-line bg-bg p-3 font-mono text-sm text-text">
          <code>{code}</code>
        </pre>
      </Panel>
    </div>
  );
}
