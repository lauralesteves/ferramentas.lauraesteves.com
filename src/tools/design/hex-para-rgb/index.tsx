import { useId, useState } from 'react';
import { Field, Panel } from '../../../components/ui';
import { ColorFormats, ContrastCheck } from '../_shared/ColorInfo';
import { parseColor, type Rgb, rgbToHex } from '../_shared/color';

const CHANNELS: { key: keyof Rgb; label: string }[] = [
  { key: 'r', label: 'Vermelho (R)' },
  { key: 'g', label: 'Verde (G)' },
  { key: 'b', label: 'Azul (B)' },
];

export default function HexParaRgb() {
  const id = useId();
  const [text, setText] = useState('#a955ff');
  const [last, setLast] = useState<Rgb>({ r: 169, g: 85, b: 255 });

  const parsed = parseColor(text);
  const rgb = parsed ?? last;

  const update = (value: string) => {
    setText(value);
    const next = parseColor(value);
    if (next) setLast(next);
  };

  const setChannel = (key: keyof Rgb, raw: string) => {
    const n = Math.max(0, Math.min(255, Math.round(Number(raw) || 0)));
    update(rgbToHex({ ...rgb, [key]: n }));
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Cor">
        <div className="flex flex-col gap-4">
          <Field
            label="Cor em HEX, RGB, HSL ou OKLCH"
            htmlFor={`${id}-text`}
            hint="Exemplos: #00f0f9, f0a, rgb(255 128 0), 255, 128, 0, hsl(270 100% 67%)."
          >
            <div className="flex gap-2">
              <input
                id={`${id}-text`}
                className="input font-mono"
                value={text}
                spellCheck={false}
                autoComplete="off"
                aria-invalid={parsed === null}
                aria-describedby={parsed ? undefined : `${id}-error`}
                onChange={(e) => update(e.target.value)}
              />
              <input
                type="color"
                aria-label="Escolher no seletor do sistema"
                className="h-11 w-14 shrink-0 cursor-pointer rounded-lg border border-line bg-bg p-1"
                value={rgbToHex(rgb)}
                onChange={(e) => update(e.target.value)}
              />
            </div>
          </Field>
          {parsed === null && (
            <p id={`${id}-error`} role="alert" className="text-sm text-danger">
              Não reconheci essa cor. Mostrando a última cor válida.
            </p>
          )}

          <div className="grid grid-cols-3 gap-3">
            {CHANNELS.map((ch) => (
              <Field key={ch.key} label={ch.label} htmlFor={`${id}-${ch.key}`}>
                <input
                  id={`${id}-${ch.key}`}
                  className="input font-mono"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={255}
                  value={rgb[ch.key]}
                  onChange={(e) => setChannel(ch.key, e.target.value)}
                />
              </Field>
            ))}
          </div>

          <div
            className="h-32 rounded-2xl border border-line"
            style={{ background: rgbToHex(rgb) }}
            role="img"
            aria-label={`Amostra da cor ${rgbToHex(rgb)}`}
          />
        </div>
      </Panel>

      <div className="flex flex-col gap-4">
        <Panel title="Formatos">
          <ColorFormats rgb={rgb} />
        </Panel>
        <Panel title="Contraste (WCAG)">
          <ContrastCheck rgb={rgb} />
        </Panel>
      </div>
    </div>
  );
}
