import { useEffect, useId, useMemo, useRef } from 'react';
import { Field } from '../../../components/ui';
import { formatNumber } from '../../../lib/format';
import type { Layer, PathKind } from './slicer';

const COLORS: Record<PathKind, string> = {
  externo: '#00f0f9',
  perimetro: '#a955ff',
  solido: '#22c55e',
  preenchimento: '#f59e0b',
};

const LABELS: Record<PathKind, string> = {
  externo: 'Perímetro externo',
  perimetro: 'Perímetros internos',
  solido: 'Camada sólida',
  preenchimento: 'Preenchimento',
};

/** Vista de cima de uma camada, com seletor de camada. */
export function LayerPreview({
  layers,
  index,
  onIndex,
}: {
  layers: Layer[];
  index: number;
  onIndex: (index: number) => void;
}) {
  const id = useId();
  const canvas = useRef<HTMLCanvasElement>(null);
  const layer = layers[index];
  // Enquadra pela maior extensão entre todas as camadas.
  const bounds = useMemo(() => {
    let minX = Number.POSITIVE_INFINITY;
    let minY = Number.POSITIVE_INFINITY;
    let maxX = Number.NEGATIVE_INFINITY;
    let maxY = Number.NEGATIVE_INFINITY;
    for (const l of layers) {
      for (const path of l.paths) {
        for (let p = 0; p < path.points.length; p += 2) {
          minX = Math.min(minX, path.points[p]);
          maxX = Math.max(maxX, path.points[p]);
          minY = Math.min(minY, path.points[p + 1]);
          maxY = Math.max(maxY, path.points[p + 1]);
        }
      }
    }
    return [minX, minY, maxX, maxY] as const;
  }, [layers]);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const width = el.clientWidth;
    const height = el.clientHeight;
    el.width = Math.round(width * dpr);
    el.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const [minX, minY, maxX, maxY] = bounds;
    if (!Number.isFinite(minX)) return;
    const margin = 12;
    const scale = Math.min(
      (width - margin * 2) / Math.max(maxX - minX, 1),
      (height - margin * 2) / Math.max(maxY - minY, 1),
    );
    const ox = (width - (maxX - minX) * scale) / 2;
    const oy = (height - (maxY - minY) * scale) / 2;
    const tx = (x: number) => ox + (x - minX) * scale;
    const ty = (y: number) => height - (oy + (y - minY) * scale);

    const drawLayer = (l: Layer, faded: boolean) => {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = faded ? 1 : Math.max(1, Math.min(3, 0.45 * scale * 0.8));
      for (const path of l.paths) {
        ctx.strokeStyle = faded ? 'rgba(138,143,163,0.25)' : COLORS[path.kind];
        ctx.beginPath();
        ctx.moveTo(tx(path.points[0]), ty(path.points[1]));
        for (let p = 2; p < path.points.length; p += 2) {
          ctx.lineTo(tx(path.points[p]), ty(path.points[p + 1]));
        }
        if (path.closed) ctx.closePath();
        ctx.stroke();
      }
    };
    if (index > 0) drawLayer(layers[index - 1], true);
    if (layer) drawLayer(layer, false);
  }, [layers, index, layer, bounds]);

  return (
    <div className="flex flex-col gap-3">
      <canvas
        ref={canvas}
        role="img"
        aria-label={`Vista de cima da camada ${index + 1} de ${layers.length}`}
        className="h-72 w-full rounded-xl border border-line bg-bg sm:h-96"
      />
      <Field
        label={`Camada ${index + 1} de ${layers.length}${layer ? ` (Z = ${formatNumber(layer.z, 2)} mm)` : ''}`}
        htmlFor={`${id}-layer`}
      >
        <input
          id={`${id}-layer`}
          type="range"
          min={0}
          max={Math.max(0, layers.length - 1)}
          value={index}
          onChange={(event) => onIndex(Number(event.target.value))}
          className="w-full accent-cyan"
        />
      </Field>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {(Object.keys(LABELS) as PathKind[]).map((kind) => (
          <li key={kind} className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ background: COLORS[kind] }}
            />
            {LABELS[kind]}
          </li>
        ))}
      </ul>
    </div>
  );
}
