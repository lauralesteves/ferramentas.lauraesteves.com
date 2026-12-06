import { CopyButton } from '../../../components/ui';
import { formatNumber } from '../../../lib/format';
import {
  formatHsl,
  formatOklch,
  formatRgb,
  type Rgb,
  rgbToHex,
  rgbToHsl,
  rgbToOklch,
  wcag,
} from './color';

/** Linhas HEX / RGB / HSL / OKLCH, cada uma com botão de copiar. */
export function ColorFormats({ rgb }: { rgb: Rgb }) {
  const rows = [
    { label: 'HEX', value: rgbToHex(rgb) },
    { label: 'RGB', value: formatRgb(rgb) },
    { label: 'HSL', value: formatHsl(rgbToHsl(rgb)) },
    { label: 'OKLCH', value: formatOklch(rgbToOklch(rgb)) },
  ];
  return (
    <dl className="flex flex-col gap-2" aria-live="polite">
      {rows.map((row) => (
        <div
          key={row.label}
          className="flex items-center gap-3 rounded-xl border border-line bg-bg px-3 py-2"
        >
          <dt className="w-14 shrink-0 text-xs font-bold uppercase tracking-wide text-muted">
            {row.label}
          </dt>
          <dd className="m-0 min-w-0 flex-1 break-all font-mono text-sm text-text">
            {row.value}
          </dd>
          <CopyButton value={row.value} />
        </div>
      ))}
    </dl>
  );
}

function Badge({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span
      className={`rounded-md px-1.5 py-0.5 text-xs font-bold ${
        ok ? 'bg-green/15 text-green' : 'bg-danger/15 text-danger'
      }`}
    >
      {label} {ok ? '✓' : '✗'}
    </span>
  );
}

/** Contraste WCAG da cor contra texto branco e preto. */
export function ContrastCheck({ rgb }: { rgb: Rgb }) {
  const hex = rgbToHex(rgb);
  const cases = [
    { name: 'Texto branco', text: '#ffffff', rgb: { r: 255, g: 255, b: 255 } },
    { name: 'Texto preto', text: '#000000', rgb: { r: 0, g: 0, b: 0 } },
  ];
  return (
    <div className="grid gap-3 sm:grid-cols-2" aria-live="polite">
      {cases.map((c) => {
        const r = wcag(rgb, c.rgb);
        return (
          <div key={c.name} className="rounded-xl border border-line bg-bg p-3">
            <div
              className="mb-2 rounded-lg px-3 py-4 text-center"
              style={{ background: hex, color: c.text }}
            >
              <span className="text-lg font-bold">Aa</span>{' '}
              <span className="text-sm">Exemplo de texto</span>
            </div>
            <p className="text-sm text-text">
              {c.name}:{' '}
              <strong className="font-mono">
                {formatNumber(r.ratio, 2)}:1
              </strong>
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Badge ok={r.aaNormal} label="AA" />
              <Badge ok={r.aaLarge} label="AA grande" />
              <Badge ok={r.aaaNormal} label="AAA" />
              <Badge ok={r.aaaLarge} label="AAA grande" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
