import { useId, useState } from 'react';
import {
  CopyButton,
  Field,
  Panel,
  Stat,
  StatGrid,
} from '../../../components/ui';
import { formatNumber, parseNumber } from '../../../lib/format';
import {
  closestPreset,
  commonSizes,
  heightFor,
  PRESETS,
  simplify,
  widthFor,
} from './lib';

const fmt = (n: number) =>
  Number.isFinite(n) ? String(Math.round(n * 100) / 100).replace('.', ',') : '';

export default function CalculadoraDeProporcao() {
  const id = useId();
  const [rw, setRw] = useState('16');
  const [rh, setRh] = useState('9');
  const [width, setWidth] = useState('1920');
  const [height, setHeight] = useState('1080');
  const [locked, setLocked] = useState(true);

  const ratioW = parseNumber(rw);
  const ratioH = parseNumber(rh);
  const ratioOk = ratioW > 0 && ratioH > 0;

  const applyRatio = (nw: string, nh: string) => {
    setRw(nw);
    setRh(nh);
    const a = parseNumber(nw);
    const b = parseNumber(nh);
    const w = parseNumber(width);
    if (a > 0 && b > 0 && w > 0) setHeight(fmt(heightFor(w, a, b)));
  };

  const changeWidth = (value: string) => {
    setWidth(value);
    const w = parseNumber(value);
    if (!(w > 0)) return;
    if (locked && ratioOk) {
      setHeight(fmt(heightFor(w, ratioW, ratioH)));
    } else {
      const s = simplify(w, parseNumber(height));
      if (s) {
        setRw(String(s[0]));
        setRh(String(s[1]));
      }
    }
  };

  const changeHeight = (value: string) => {
    setHeight(value);
    const h = parseNumber(value);
    if (!(h > 0)) return;
    if (locked && ratioOk) {
      setWidth(fmt(widthFor(h, ratioW, ratioH)));
    } else {
      const s = simplify(parseNumber(width), h);
      if (s) {
        setRw(String(s[0]));
        setRh(String(s[1]));
      }
    }
  };

  const w = parseNumber(width);
  const h = parseNumber(height);
  const simplified = simplify(w, h);
  const named = closestPreset(w, h);
  const sizes = ratioOk ? commonSizes(ratioW, ratioH) : [];
  const simplifiedText = simplified ? `${simplified[0]}:${simplified[1]}` : '—';

  // Caixa de prévia limitada a 240 px no maior lado.
  const scale = w > 0 && h > 0 ? 240 / Math.max(w, h) : 0;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="flex flex-col gap-4">
        <Panel title="Proporção">
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
              <Field label="Largura (proporção)" htmlFor={`${id}-rw`}>
                <input
                  id={`${id}-rw`}
                  className="input"
                  inputMode="decimal"
                  value={rw}
                  onChange={(e) => applyRatio(e.target.value, rh)}
                />
              </Field>
              <span className="pb-2 text-xl font-bold text-muted">:</span>
              <Field label="Altura (proporção)" htmlFor={`${id}-rh`}>
                <input
                  id={`${id}-rh`}
                  className="input"
                  inputMode="decimal"
                  value={rh}
                  onChange={(e) => applyRatio(rw, e.target.value)}
                />
              </Field>
            </div>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => {
                const active = ratioW === p.w && ratioH === p.h;
                return (
                  <button
                    key={p.label}
                    type="button"
                    title={p.use}
                    aria-pressed={active}
                    className={`btn btn-ghost !min-h-9 !px-3 text-sm ${active ? '!border-cyan !text-cyan' : ''}`}
                    onClick={() => applyRatio(String(p.w), String(p.h))}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>
        </Panel>

        <Panel title="Dimensões">
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Largura (px)" htmlFor={`${id}-w`}>
                <input
                  id={`${id}-w`}
                  className="input"
                  inputMode="decimal"
                  value={width}
                  onChange={(e) => changeWidth(e.target.value)}
                />
              </Field>
              <Field label="Altura (px)" htmlFor={`${id}-h`}>
                <input
                  id={`${id}-h`}
                  className="input"
                  inputMode="decimal"
                  value={height}
                  onChange={(e) => changeHeight(e.target.value)}
                />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={locked}
                onChange={(e) => setLocked(e.target.checked)}
              />
              Travar proporção
            </label>
            <p className="text-xs text-muted">
              {locked
                ? 'Mude a largura ou a altura e o outro lado acompanha a proporção.'
                : 'Destravado: digite as duas medidas para descobrir a proporção delas.'}
            </p>
          </div>
        </Panel>
      </div>

      <div className="flex flex-col gap-4">
        <Panel
          title="Resultado"
          actions={
            <CopyButton
              value={w > 0 && h > 0 ? `${fmt(w)}×${fmt(h)}` : ''}
              label="Copiar medidas"
            />
          }
        >
          <div aria-live="polite">
            <StatGrid>
              <Stat
                label="Medidas"
                value={w > 0 && h > 0 ? `${fmt(w)}×${fmt(h)}` : '—'}
                highlight
              />
              <Stat
                label="Proporção simplificada"
                value={simplifiedText}
                hint={
                  named && !named.exact
                    ? `Aproximadamente ${named.label}`
                    : undefined
                }
              />
              <Stat
                label="Razão decimal"
                value={w > 0 && h > 0 ? `${formatNumber(w / h, 3)}:1` : '—'}
              />
            </StatGrid>
          </div>
          {scale > 0 && (
            <div className="mt-4 flex h-64 items-center justify-center rounded-xl border border-line bg-bg">
              <div
                className="gradient-border flex items-center justify-center rounded-md text-xs text-muted"
                style={{
                  width: Math.max(8, w * scale),
                  height: Math.max(8, h * scale),
                }}
                role="img"
                aria-label={`Prévia na proporção ${simplifiedText}`}
              >
                {simplifiedText}
              </div>
            </div>
          )}
        </Panel>

        {sizes.length > 0 && (
          <Panel title={`Tamanhos comuns em ${rw}:${rh}`}>
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-muted">
                <tr>
                  <th className="py-1 font-medium">Largura</th>
                  <th className="py-1 font-medium">Altura</th>
                  <th className="py-1" />
                </tr>
              </thead>
              <tbody className="font-mono">
                {sizes.map((s) => (
                  <tr key={`${s.w}x${s.h}`} className="border-t border-line">
                    <td className="py-1.5">{s.w} px</td>
                    <td className="py-1.5">{s.h} px</td>
                    <td className="py-1.5 text-right">
                      <button
                        type="button"
                        className="link text-xs"
                        onClick={() => {
                          setWidth(String(s.w));
                          setHeight(String(s.h));
                        }}
                      >
                        Usar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        )}
      </div>
    </div>
  );
}
