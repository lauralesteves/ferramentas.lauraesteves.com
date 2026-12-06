import { useId, useState } from 'react';
import { CopyButton, Field, Panel } from '../../../components/ui';
import { parseNumber } from '../../../lib/format';
import { convertCss, cssNumber, pxToRem, REFERENCE_PX, remToPx } from './lib';

const EXAMPLE = `.card {
  padding: 24px 32px;
  margin-bottom: 16px;
  font-size: 14px;
  border: 1px solid #2a2a44;
  border-radius: 12px;
}`;

export default function PxParaRem() {
  const id = useId();
  const [baseText, setBaseText] = useState('16');
  const [px, setPx] = useState('24');
  const [rem, setRem] = useState('1.5');
  const [css, setCss] = useState(EXAMPLE);
  const [keepHairline, setKeepHairline] = useState(true);

  const parsedBase = parseNumber(baseText);
  const base = parsedBase > 0 ? parsedBase : 16;

  const changeBase = (value: string) => {
    setBaseText(value);
    const b = parseNumber(value);
    const p = parseNumber(px);
    if (b > 0 && Number.isFinite(p)) setRem(cssNumber(pxToRem(p, b)));
  };

  const changePx = (value: string) => {
    setPx(value);
    const p = parseNumber(value);
    setRem(Number.isFinite(p) ? cssNumber(pxToRem(p, base)) : '');
  };

  const changeRem = (value: string) => {
    setRem(value);
    const r = parseNumber(value);
    setPx(Number.isFinite(r) ? cssNumber(remToPx(r, base)) : '');
  };

  const converted = convertCss(css, { base, keepUpTo: keepHairline ? 1 : 0 });

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Conversor">
          <div className="flex flex-col gap-4">
            <Field
              label="Tamanho base da fonte (px)"
              htmlFor={`${id}-base`}
              hint="O padrão dos navegadores é 16 px. Mude se o seu html tiver outro font-size."
            >
              <input
                id={`${id}-base`}
                className="input"
                inputMode="decimal"
                value={baseText}
                aria-invalid={!(parsedBase > 0)}
                onChange={(e) => changeBase(e.target.value)}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Pixels (px)" htmlFor={`${id}-px`}>
                <input
                  id={`${id}-px`}
                  className="input font-mono"
                  inputMode="decimal"
                  value={px}
                  onChange={(e) => changePx(e.target.value)}
                />
              </Field>
              <Field label="rem" htmlFor={`${id}-rem`}>
                <input
                  id={`${id}-rem`}
                  className="input font-mono"
                  inputMode="decimal"
                  value={rem}
                  onChange={(e) => changeRem(e.target.value)}
                />
              </Field>
            </div>
            <div
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-bg px-3 py-2"
              aria-live="polite"
            >
              <span className="font-mono text-lg text-text">
                {px || '0'}px ={' '}
                <span className="gradient-text font-bold">{rem || '0'}rem</span>
              </span>
              <div className="flex gap-2">
                <CopyButton value={rem ? `${rem}rem` : ''} label="Copiar rem" />
                <CopyButton value={px ? `${px}px` : ''} label="Copiar px" />
              </div>
            </div>
          </div>
        </Panel>

        <Panel title={`Tabela de referência (base ${cssNumber(base)} px)`}>
          <div className="max-h-96 overflow-y-auto rounded-xl border border-line">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-surface-2 text-xs uppercase text-muted">
                <tr>
                  <th className="px-3 py-2 font-medium">px</th>
                  <th className="px-3 py-2 font-medium">rem</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody className="font-mono">
                {REFERENCE_PX.map((value) => {
                  const r = `${cssNumber(pxToRem(value, base))}rem`;
                  return (
                    <tr key={value} className="border-t border-line">
                      <td className="px-3 py-1.5">{value}px</td>
                      <td className="px-3 py-1.5 text-cyan">{r}</td>
                      <td className="px-3 py-1 text-right">
                        <CopyButton value={r} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      <Panel title="Converter um trecho de CSS">
        <div className="grid gap-4 lg:grid-cols-2">
          <Field label="CSS com px" htmlFor={`${id}-css`}>
            <textarea
              id={`${id}-css`}
              className="input font-mono text-sm"
              spellCheck={false}
              value={css}
              onChange={(e) => setCss(e.target.value)}
            />
          </Field>
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-text">CSS com rem</span>
              <CopyButton value={converted.output} />
            </div>
            <pre
              className="min-h-40 flex-1 overflow-x-auto rounded-[0.625rem] border border-line bg-bg p-3 font-mono text-sm text-text"
              aria-live="polite"
            >
              <code>{converted.output}</code>
            </pre>
            <p className="text-xs text-muted">
              {converted.count === 1
                ? '1 valor convertido.'
                : `${converted.count} valores convertidos.`}
            </p>
          </div>
        </div>
        <label className="mt-3 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={keepHairline}
            onChange={(e) => setKeepHairline(e.target.checked)}
          />
          Manter 1px em px (bordas finas)
        </label>
      </Panel>
    </div>
  );
}
