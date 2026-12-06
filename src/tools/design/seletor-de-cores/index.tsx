import { useEffect, useId, useState } from 'react';
import { CopyButton, Field, Panel } from '../../../components/ui';
import { ColorFormats, ContrastCheck } from '../_shared/ColorInfo';
import {
  type Hsl,
  hexToRgb,
  hslToRgb,
  randomHex,
  readableOn,
  rgbToHex,
  rgbToHsl,
} from '../_shared/color';
import { colorScale, pushRecent, scaleToCss } from './lib';

interface EyeDropperResult {
  sRGBHex: string;
}
type EyeDropperCtor = new () => { open: () => Promise<EyeDropperResult> };

const getEyeDropper = (): EyeDropperCtor | undefined =>
  typeof window !== 'undefined'
    ? (window as unknown as { EyeDropper?: EyeDropperCtor }).EyeDropper
    : undefined;

const SLIDERS: {
  key: keyof Hsl;
  label: string;
  max: number;
  unit: string;
  track: (hsl: Hsl) => string;
}[] = [
  {
    key: 'h',
    label: 'Matiz',
    max: 359,
    unit: '°',
    track: () =>
      'linear-gradient(90deg, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)',
  },
  {
    key: 's',
    label: 'Saturação',
    max: 100,
    unit: '%',
    track: ({ h, l }) =>
      `linear-gradient(90deg, hsl(${h} 0% ${l}%), hsl(${h} 100% ${l}%))`,
  },
  {
    key: 'l',
    label: 'Luminosidade',
    max: 100,
    unit: '%',
    track: ({ h, s }) =>
      `linear-gradient(90deg, #000, hsl(${h} ${s}% 50%), #fff)`,
  },
];

export default function SeletorDeCores() {
  const id = useId();
  const [hsl, setHsl] = useState<Hsl>({ h: 183, s: 100, l: 49 });
  const [recent, setRecent] = useState<string[]>([]);
  const [scaleName, setScaleName] = useState('primaria');
  const rgb = hslToRgb(hsl);
  const hex = rgbToHex(rgb);
  const eyeDropper = getEyeDropper();

  // Guarda no histórico depois que a pessoa para de mexer por um instante.
  useEffect(() => {
    const t = setTimeout(() => setRecent((list) => pushRecent(list, hex)), 700);
    return () => clearTimeout(t);
  }, [hex]);

  const setFromHex = (value: string) => {
    const next = hexToRgb(value);
    if (next) setHsl(rgbToHsl(next));
  };

  const pickFromScreen = async () => {
    if (!eyeDropper) return;
    try {
      const result = await new eyeDropper().open();
      setFromHex(result.sRGBHex);
    } catch {
      // A pessoa cancelou com Esc.
    }
  };

  const scale = colorScale(hsl);

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Escolha a cor">
          <div className="flex flex-col gap-4">
            <div
              className="flex h-40 items-end justify-between rounded-2xl border border-line p-4"
              style={{ background: hex, color: readableOn(rgb) }}
            >
              <span className="font-mono text-2xl font-bold" aria-live="polite">
                {hex}
              </span>
              <input
                type="color"
                aria-label="Abrir o seletor de cores do sistema"
                className="h-11 w-14 cursor-pointer rounded-lg border border-line bg-bg p-1"
                value={hex}
                onChange={(e) => setFromHex(e.target.value)}
              />
            </div>

            {SLIDERS.map((sl) => (
              <Field
                key={sl.key}
                label={`${sl.label}: ${Math.round(hsl[sl.key])}${sl.unit}`}
                htmlFor={`${id}-${sl.key}`}
              >
                <input
                  id={`${id}-${sl.key}`}
                  type="range"
                  min={0}
                  max={sl.max}
                  value={Math.round(hsl[sl.key])}
                  onChange={(e) =>
                    setHsl({ ...hsl, [sl.key]: Number(e.target.value) })
                  }
                  className="h-3 w-full cursor-pointer appearance-none rounded-full"
                  style={{ background: sl.track(hsl) }}
                />
              </Field>
            ))}

            <div className="flex flex-wrap gap-2">
              {eyeDropper && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={pickFromScreen}
                >
                  Pegar cor da tela
                </button>
              )}
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setFromHex(randomHex())}
              >
                Cor aleatória
              </button>
            </div>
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

      <Panel
        title="Escala de tons"
        actions={
          <CopyButton value={scaleToCss(scaleName, scale)} label="Copiar CSS" />
        }
      >
        <div className="mb-3 max-w-xs">
          <Field label="Nome das variáveis" htmlFor={`${id}-scale`}>
            <input
              id={`${id}-scale`}
              className="input font-mono"
              value={scaleName}
              onChange={(e) => setScaleName(e.target.value)}
            />
          </Field>
        </div>
        <ul className="grid grid-cols-5 gap-2 sm:grid-cols-10">
          {scale.map((s) => {
            const sRgb = hexToRgb(s.hex) ?? rgb;
            return (
              <li key={s.step}>
                <button
                  type="button"
                  className="flex h-20 w-full flex-col items-center justify-end rounded-xl border border-line p-1 text-[11px] font-mono"
                  style={{ background: s.hex, color: readableOn(sRgb) }}
                  onClick={() => setFromHex(s.hex)}
                  aria-label={`Usar o tom ${s.step}, ${s.hex}`}
                >
                  <span className="font-bold">{s.step}</span>
                  <span>{s.hex}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </Panel>

      {recent.length > 0 && (
        <Panel title="Cores recentes">
          <ul className="flex flex-wrap gap-2">
            {recent.map((c) => (
              <li key={c}>
                <button
                  type="button"
                  className="h-10 w-10 rounded-lg border border-line"
                  style={{ background: c }}
                  title={c}
                  aria-label={`Voltar para ${c}`}
                  onClick={() => setFromHex(c)}
                />
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}
