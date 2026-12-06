import { useId, useRef, useState } from 'react';
import { CopyButton, Field, Panel, Segmented } from '../../../components/ui';
import { randomHex } from '../_shared/color';
import {
  type Gradient,
  type GradientType,
  gradientCss,
  gradientValue,
  newStop,
  PRESETS,
  type RadialShape,
  type Stop,
} from './lib';

const TYPES: { value: GradientType; label: string }[] = [
  { value: 'linear', label: 'Linear' },
  { value: 'radial', label: 'Radial' },
  { value: 'conic', label: 'Cônico' },
];

const SHAPES: { value: RadialShape; label: string }[] = [
  { value: 'circle', label: 'Círculo' },
  { value: 'ellipse', label: 'Elipse' },
];

const ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

const initial: Gradient = {
  type: 'linear',
  angle: 90,
  shape: 'circle',
  x: 50,
  y: 50,
  repeating: false,
  stops: [
    { id: 1, color: '#00f0f9', position: 0, opacity: 100 },
    { id: 2, color: '#a955ff', position: 100, opacity: 100 },
  ],
};

export default function GeradorDeGradienteCss() {
  const id = useId();
  const [g, setG] = useState<Gradient>(initial);
  const nextId = useRef(3);

  const set = (patch: Partial<Gradient>) =>
    setG((cur) => ({ ...cur, ...patch }));
  const setStop = (stopId: number, patch: Partial<Stop>) =>
    setG((cur) => ({
      ...cur,
      stops: cur.stops.map((s) => (s.id === stopId ? { ...s, ...patch } : s)),
    }));

  const addStop = () => {
    const stop = newStop(g.stops, nextId.current);
    nextId.current += 1;
    set({ stops: [...g.stops, stop] });
  };

  const removeStop = (stopId: number) =>
    set({ stops: g.stops.filter((s) => s.id !== stopId) });

  const applyPreset = (index: number) => {
    const preset = PRESETS[index];
    set({
      angle: preset.angle,
      stops: preset.stops.map(([color, position]) => {
        const stop = { id: nextId.current, color, position, opacity: 100 };
        nextId.current += 1;
        return stop;
      }),
    });
  };

  const randomize = () => {
    set({
      angle: Math.floor(Math.random() * 8) * 45,
      stops: [0, 100].map((position) => {
        const stop = {
          id: nextId.current,
          color: randomHex(),
          position,
          opacity: 100,
        };
        nextId.current += 1;
        return stop;
      }),
    });
  };

  const css = gradientCss(g);
  const value = gradientValue(g);
  const showAngle = g.type !== 'radial';
  const showCenter = g.type !== 'linear';

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-4">
        <Panel title="Tipo">
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <Segmented
                label="Tipo de gradiente"
                value={g.type}
                options={TYPES}
                onChange={(type) => set({ type })}
              />
              {g.type === 'radial' && (
                <Segmented
                  label="Forma"
                  value={g.shape}
                  options={SHAPES}
                  onChange={(shape) => set({ shape })}
                />
              )}
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={g.repeating}
                  onChange={(e) => set({ repeating: e.target.checked })}
                />
                Repetir
              </label>
            </div>

            {showAngle && (
              <Field label={`Ângulo: ${g.angle}°`} htmlFor={`${id}-angle`}>
                <input
                  id={`${id}-angle`}
                  type="range"
                  min={0}
                  max={359}
                  value={g.angle}
                  onChange={(e) => set({ angle: Number(e.target.value) })}
                />
                <div className="flex flex-wrap gap-1">
                  {ANGLES.map((a) => (
                    <button
                      key={a}
                      type="button"
                      className={`btn btn-ghost !min-h-8 !px-2 text-xs ${g.angle === a ? '!border-cyan !text-cyan' : ''}`}
                      aria-pressed={g.angle === a}
                      onClick={() => set({ angle: a })}
                    >
                      {a}°
                    </button>
                  ))}
                </div>
              </Field>
            )}

            {showCenter && (
              <div className="grid grid-cols-2 gap-3">
                <Field label={`Centro X: ${g.x}%`} htmlFor={`${id}-x`}>
                  <input
                    id={`${id}-x`}
                    type="range"
                    min={0}
                    max={100}
                    value={g.x}
                    onChange={(e) => set({ x: Number(e.target.value) })}
                  />
                </Field>
                <Field label={`Centro Y: ${g.y}%`} htmlFor={`${id}-y`}>
                  <input
                    id={`${id}-y`}
                    type="range"
                    min={0}
                    max={100}
                    value={g.y}
                    onChange={(e) => set({ y: Number(e.target.value) })}
                  />
                </Field>
              </div>
            )}
          </div>
        </Panel>

        <Panel
          title={`Paradas de cor (${g.stops.length})`}
          actions={
            <button
              type="button"
              className="btn btn-ghost !min-h-9 !px-3 text-sm"
              onClick={addStop}
            >
              + Adicionar cor
            </button>
          }
        >
          <ul className="flex flex-col gap-3">
            {g.stops.map((stop, index) => (
              <li
                key={stop.id}
                className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-line bg-bg p-3"
              >
                <input
                  type="color"
                  aria-label={`Cor da parada ${index + 1}`}
                  className="h-11 w-12 cursor-pointer rounded-lg border border-line bg-bg p-1"
                  value={stop.color}
                  onChange={(e) => setStop(stop.id, { color: e.target.value })}
                />
                <div className="grid gap-2 sm:grid-cols-2">
                  <label className="flex flex-col gap-1 text-xs text-muted">
                    Posição: {stop.position}%
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={stop.position}
                      onChange={(e) =>
                        setStop(stop.id, { position: Number(e.target.value) })
                      }
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs text-muted">
                    Opacidade: {stop.opacity}%
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={stop.opacity}
                      onChange={(e) =>
                        setStop(stop.id, { opacity: Number(e.target.value) })
                      }
                    />
                  </label>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost !min-h-9 !px-3 text-sm"
                  disabled={g.stops.length <= 2}
                  aria-label={`Remover a parada ${index + 1}`}
                  onClick={() => removeStop(stop.id)}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="flex flex-col gap-4">
        <Panel title="Prévia">
          <div
            className="h-64 rounded-2xl border border-line"
            style={{
              backgroundImage: `${value}, repeating-conic-gradient(#2a2a44 0% 25%, #1a1a2e 0% 50%)`,
              backgroundSize: 'auto, 20px 20px',
            }}
            role="img"
            aria-label="Prévia do gradiente"
          />
        </Panel>

        <Panel
          title="CSS"
          actions={<CopyButton value={css} label="Copiar CSS" />}
        >
          <pre
            className="overflow-x-auto whitespace-pre-wrap break-all rounded-xl border border-line bg-bg p-3 font-mono text-sm text-text"
            aria-live="polite"
          >
            <code>{css}</code>
          </pre>
        </Panel>

        <Panel
          title="Modelos"
          actions={
            <button
              type="button"
              className="btn btn-ghost !min-h-9 !px-3 text-sm"
              onClick={randomize}
            >
              Aleatório
            </button>
          }
        >
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {PRESETS.map((preset, index) => (
              <li key={preset.name}>
                <button
                  type="button"
                  className="flex w-full flex-col overflow-hidden rounded-xl border border-line bg-bg text-left hover:border-cyan"
                  onClick={() => applyPreset(index)}
                >
                  <span
                    className="h-12 w-full"
                    style={{
                      background: `linear-gradient(${preset.angle}deg, ${preset.stops
                        .map(([c, p]) => `${c} ${p}%`)
                        .join(', ')})`,
                    }}
                  />
                  <span className="px-2 py-1 text-xs text-text">
                    {preset.name}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
