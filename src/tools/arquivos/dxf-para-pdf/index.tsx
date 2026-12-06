import { useId, useMemo, useState } from 'react';
import {
  Field,
  FileDrop,
  Panel,
  Segmented,
  Stat,
  StatGrid,
} from '../../../components/ui';
import { downloadBlob } from '../../../lib/download';
import { formatBytes, formatNumber, parseNumber } from '../../../lib/format';
import {
  type DxfDrawing,
  DxfError,
  decodeDxf,
  INSUNITS_LABEL,
  parseDxf,
  type TextShape,
  unitsToMm,
} from './dxf';
import {
  boundsSize,
  computeLayout,
  groupPaths,
  type Orientation,
  type PaperSize,
  type ScaleMode,
  suggestScale,
  svgPathData,
} from './layout';

type UnitChoice = 'auto' | 'mm' | 'cm' | 'm' | 'pol';

const UNIT_MM: Record<Exclude<UnitChoice, 'auto'>, number> = {
  mm: 1,
  cm: 10,
  m: 1000,
  pol: 25.4,
};

const formatMm = (mm: number) =>
  mm >= 10_000
    ? `${formatNumber(mm / 1000, 2)} m`
    : `${formatNumber(mm, 1)} mm`;

export default function DxfParaPdf() {
  const id = useId();
  const [file, setFile] = useState<File | null>(null);
  const [drawing, setDrawing] = useState<DxfDrawing | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [unit, setUnit] = useState<UnitChoice>('auto');
  const [paper, setPaper] = useState<PaperSize>('A4');
  const [orientation, setOrientation] = useState<Orientation>('paisagem');
  const [mode, setMode] = useState<ScaleMode>('ajustar');
  const [scaleText, setScaleText] = useState('100');
  const [marginText, setMarginText] = useState('10');
  const [lineText, setLineText] = useState('0,25');
  const [black, setBlack] = useState(false);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);

  const handleFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setFile(f);
    setDrawing(null);
    setError('');
    setHidden(new Set());
    setLoading(true);
    try {
      const bytes = new Uint8Array(await f.arrayBuffer());
      // Deixa a tela respirar antes do trabalho pesado.
      await new Promise((r) => setTimeout(r, 0));
      const parsed = parseDxf(decodeDxf(bytes));
      if (!parsed.shapes.length) {
        setError(
          'Não encontrei nada que eu saiba desenhar neste DXF (linhas, polilinhas, círculos, arcos ou textos).',
        );
      }
      setDrawing(parsed);
      setUnit('auto');
    } catch (err) {
      setError(
        err instanceof DxfError
          ? err.message
          : 'Não consegui ler este arquivo. Confira se é um DXF em texto (ASCII).',
      );
    } finally {
      setLoading(false);
    }
  };

  const unitMm =
    unit === 'auto' ? unitsToMm(drawing?.insUnits ?? 0) : UNIT_MM[unit];
  const size = boundsSize(drawing?.bounds ?? null);
  const realW = size.w * unitMm;
  const realH = size.h * unitMm;
  const margin = parseNumber(marginText);
  const scaleN = parseNumber(scaleText);
  const lineWidth = parseNumber(lineText);
  const validScale = Number.isFinite(scaleN) && scaleN > 0;

  const layoutBase = {
    drawingW: realW,
    drawingH: realH,
    paper,
    orientation,
    marginMm: Number.isFinite(margin) ? margin : 10,
  };
  const layout = computeLayout({
    ...layoutBase,
    mode,
    scaleN: validScale ? scaleN : 1,
  });
  const suggestion = drawing?.bounds ? suggestScale(layoutBase) : null;

  const groups = useMemo(
    () => (drawing ? groupPaths(drawing.shapes, black, hidden) : []),
    [drawing, black, hidden],
  );
  const pathData = useMemo(
    () => groups.map((g) => ({ color: g.color, d: svgPathData(g) })),
    [groups],
  );
  const texts = useMemo(
    () =>
      (drawing?.shapes.filter(
        (s) => s.kind === 'text' && !hidden.has(s.layer),
      ) ?? []) as TextShape[],
    [drawing, hidden],
  );

  const totalEntities = drawing
    ? Object.values(drawing.counts).reduce((a, b) => a + b, 0)
    : 0;
  const ignoredEntries = drawing ? Object.entries(drawing.ignored) : [];

  const exportPdf = async () => {
    if (!drawing?.bounds || !file) return;
    setBusy(true);
    try {
      const { buildPdf } = await import('./pdf');
      const bytes = await buildPdf({
        shapes: drawing.shapes,
        bounds: drawing.bounds,
        unitMm,
        layout,
        black,
        lineWidthMm:
          Number.isFinite(lineWidth) && lineWidth > 0 ? lineWidth : 0.25,
        hiddenLayers: hidden,
        title: file.name,
      });
      const name = file.name.replace(/\.dxf$/i, '') || 'desenho';
      downloadBlob(
        new Blob([bytes as BlobPart], { type: 'application/pdf' }),
        `${name}.pdf`,
      );
    } catch {
      setError('Não consegui gerar o PDF deste desenho.');
    } finally {
      setBusy(false);
    }
  };

  // Transformação do desenho para o papel (mm, Y para baixo no SVG).
  const b = drawing?.bounds;
  const k = unitMm * layout.scale;
  const matrix = b
    ? `matrix(${k} 0 0 ${-k} ${layout.offsetX - b.minX * k} ${
        layout.pageH - layout.offsetY + b.minY * k
      })`
    : '';
  const marginMm = Number.isFinite(margin) ? Math.max(0, margin) : 10;

  return (
    <div className="grid gap-4">
      <Panel>
        <FileDrop
          accept=".dxf,application/dxf,image/vnd.dxf"
          onFiles={handleFile}
          label="Solte um arquivo DXF aqui ou clique para escolher"
          hint="O arquivo é lido no seu navegador e não é enviado para lugar nenhum."
        />
        <div className="mt-3 rounded-xl border border-line bg-bg p-3 text-sm text-muted">
          <p>
            <strong className="text-text">Tem um DWG?</strong> O DWG é um
            formato fechado da Autodesk, sem especificação pública, por isso
            esta ferramenta lê DXF, a versão aberta do mesmo desenho. No
            AutoCAD, LibreCAD, QCAD, DraftSight ou FreeCAD, use{' '}
            <em>Salvar como &gt; DXF</em> (de preferência ASCII, versão 2000 ou
            mais nova) e solte o arquivo aqui.
          </p>
        </div>
        {loading && (
          <p className="mt-3 text-sm text-muted" aria-live="polite">
            Lendo o desenho…
          </p>
        )}
        {error && (
          <p className="mt-3 text-sm text-danger" role="alert">
            {error}
          </p>
        )}
      </Panel>

      {drawing?.bounds && (
        <>
          <Panel title="Desenho">
            <StatGrid>
              <Stat
                label="Tamanho real"
                value={`${formatMm(realW)} × ${formatMm(realH)}`}
                highlight
              />
              <Stat label="Entidades" value={formatNumber(totalEntities, 0)} />
              <Stat
                label="Camadas"
                value={formatNumber(drawing.layers.length, 0)}
              />
              <Stat
                label="Unidade no arquivo"
                value={INSUNITS_LABEL[drawing.insUnits] ?? 'desconhecida'}
                hint={file ? formatBytes(file.size) : undefined}
              />
            </StatGrid>
            <p className="mt-3 text-sm text-muted">
              {Object.entries(drawing.counts)
                .map(([type, n]) => `${type}: ${formatNumber(n, 0)}`)
                .join(' · ')}
            </p>
            {ignoredEntries.length > 0 && (
              <p className="mt-2 text-sm text-amber">
                Não desenhado (não suportado ou oculto):{' '}
                {ignoredEntries
                  .map(([type, n]) => `${type} (${formatNumber(n, 0)})`)
                  .join(', ')}
                . Hachuras, cotas e imagens ficam de fora; se precisar delas,
                exploda-as no seu CAD antes de exportar o DXF.
              </p>
            )}
          </Panel>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,22rem)_1fr]">
            <Panel title="Página">
              <div className="grid gap-4">
                <Field
                  label="Unidade do desenho"
                  htmlFor={`${id}-unit`}
                  hint="Use se as medidas parecerem erradas (ex.: desenho feito em metros sem unidade no arquivo)."
                >
                  <select
                    id={`${id}-unit`}
                    className="input"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value as UnitChoice)}
                  >
                    <option value="auto">
                      Do arquivo ({INSUNITS_LABEL[drawing.insUnits] ?? '?'}
                      {drawing.insUnits === 0 ? ', tratado como mm' : ''})
                    </option>
                    <option value="mm">Milímetros</option>
                    <option value="cm">Centímetros</option>
                    <option value="m">Metros</option>
                    <option value="pol">Polegadas (desenho importado)</option>
                  </select>
                </Field>
                <div className="flex flex-wrap gap-2">
                  <Segmented
                    label="Tamanho do papel"
                    value={paper}
                    options={[
                      { value: 'A4', label: 'A4' },
                      { value: 'A3', label: 'A3' },
                    ]}
                    onChange={setPaper}
                  />
                  <Segmented
                    label="Orientação"
                    value={orientation}
                    options={[
                      { value: 'retrato', label: 'Retrato' },
                      { value: 'paisagem', label: 'Paisagem' },
                    ]}
                    onChange={setOrientation}
                  />
                </div>
                <Segmented
                  label="Escala"
                  value={mode}
                  options={[
                    { value: 'ajustar', label: 'Ajustar à página' },
                    { value: 'escala', label: 'Escala 1:N' },
                  ]}
                  onChange={setMode}
                />
                {mode === 'escala' && (
                  <Field
                    label="Escala 1:N"
                    htmlFor={`${id}-scale`}
                    hint={
                      suggestion
                        ? `Menor escala usual que cabe: 1:${formatNumber(suggestion)}`
                        : undefined
                    }
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-muted">1:</span>
                      <input
                        id={`${id}-scale`}
                        className="input"
                        inputMode="decimal"
                        value={scaleText}
                        onChange={(e) => setScaleText(e.target.value)}
                        aria-invalid={!validScale}
                      />
                    </div>
                  </Field>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Margem (mm)" htmlFor={`${id}-margin`}>
                    <input
                      id={`${id}-margin`}
                      className="input"
                      inputMode="decimal"
                      value={marginText}
                      onChange={(e) => setMarginText(e.target.value)}
                    />
                  </Field>
                  <Field label="Espessura da linha (mm)" htmlFor={`${id}-line`}>
                    <input
                      id={`${id}-line`}
                      className="input"
                      inputMode="decimal"
                      value={lineText}
                      onChange={(e) => setLineText(e.target.value)}
                    />
                  </Field>
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={black}
                    onChange={(e) => setBlack(e.target.checked)}
                  />
                  Imprimir tudo em preto
                </label>

                <div aria-live="polite" className="text-sm">
                  <p className="text-muted">
                    Escala no papel:{' '}
                    <strong className="text-text">
                      {layout.scaleN >= 1
                        ? `1:${formatNumber(layout.scaleN, 2)}`
                        : `${formatNumber(1 / layout.scaleN, 2)}:1`}
                    </strong>{' '}
                    · desenho com {formatNumber(layout.drawnW, 1)} ×{' '}
                    {formatNumber(layout.drawnH, 1)} mm na folha
                  </p>
                  {!layout.fits && (
                    <p className="mt-1 text-amber" role="alert">
                      Nesta escala o desenho não cabe na área útil da folha e
                      vai ser cortado.
                      {suggestion
                        ? ` Tente 1:${formatNumber(suggestion)} ou "Ajustar à página".`
                        : ' Tente "Ajustar à página".'}
                    </p>
                  )}
                </div>

                {drawing.layers.length > 1 && (
                  <fieldset className="grid gap-1">
                    <legend className="mb-1 text-sm font-medium">
                      Camadas
                    </legend>
                    <div className="max-h-48 overflow-auto rounded-xl border border-line bg-bg p-2">
                      {drawing.layers.map((layer) => (
                        <label
                          key={layer.name}
                          className="flex items-center gap-2 py-0.5 text-sm"
                        >
                          <input
                            type="checkbox"
                            checked={!hidden.has(layer.name)}
                            onChange={(e) => {
                              const next = new Set(hidden);
                              if (e.target.checked) next.delete(layer.name);
                              else next.add(layer.name);
                              setHidden(next);
                            }}
                          />
                          <span
                            aria-hidden="true"
                            className="inline-block size-3 rounded-sm border border-line"
                            style={{ background: layer.color }}
                          />
                          <span className="truncate">{layer.name}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )}

                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={exportPdf}
                  disabled={busy || (mode === 'escala' && !validScale)}
                >
                  {busy ? 'Gerando PDF…' : 'Baixar PDF'}
                </button>
              </div>
            </Panel>

            <Panel title="Prévia da folha">
              <div className="flex justify-center rounded-xl bg-surface-2 p-3">
                <svg
                  viewBox={`0 0 ${layout.pageW} ${layout.pageH}`}
                  className="h-auto max-h-[75vh] w-full"
                  style={{ aspectRatio: `${layout.pageW} / ${layout.pageH}` }}
                  role="img"
                  aria-label={`Prévia da folha ${paper} ${orientation} com o desenho`}
                >
                  <defs>
                    <clipPath id={`${id}-page`}>
                      <rect width={layout.pageW} height={layout.pageH} />
                    </clipPath>
                  </defs>
                  <rect
                    width={layout.pageW}
                    height={layout.pageH}
                    fill="#fff"
                  />
                  <rect
                    x={marginMm}
                    y={marginMm}
                    width={Math.max(0, layout.pageW - 2 * marginMm)}
                    height={Math.max(0, layout.pageH - 2 * marginMm)}
                    fill="none"
                    stroke="#9aa3b5"
                    strokeWidth={0.3}
                    strokeDasharray="2 2"
                  />
                  <g clipPath={`url(#${id}-page)`}>
                    <g transform={matrix}>
                      {pathData.map((p) => (
                        <path
                          key={p.color}
                          d={p.d}
                          fill="none"
                          stroke={p.color}
                          strokeWidth={1}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          vectorEffect="non-scaling-stroke"
                        />
                      ))}
                      {texts.map((t, i) => (
                        <SvgText
                          // biome-ignore lint/suspicious/noArrayIndexKey: lista estática
                          key={i}
                          shape={t}
                          black={black}
                        />
                      ))}
                    </g>
                  </g>
                </svg>
              </div>
              <p className="mt-2 text-xs text-muted">
                A linha tracejada marca a margem. A prévia usa traço fino; o PDF
                usa a espessura escolhida.
              </p>
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}

function SvgText({ shape, black }: { shape: TextShape; black: boolean }) {
  const size = shape.height / 0.718;
  const gap = shape.height * 1.667;
  const total = (shape.lines.length - 1) * gap;
  const firstBase =
    shape.vAlign === 'top'
      ? shape.height
      : shape.vAlign === 'middle'
        ? shape.height / 2 - total / 2
        : shape.vAlign === 'bottom'
          ? -total - shape.height * 0.2
          : 0;
  const anchor =
    shape.hAlign === 'center'
      ? 'middle'
      : shape.hAlign === 'right'
        ? 'end'
        : 'start';
  return (
    <g
      transform={`translate(${shape.at.x} ${shape.at.y}) rotate(${shape.rotation}) scale(1 -1)`}
    >
      <text
        fontFamily="Helvetica, Arial, sans-serif"
        fontSize={size}
        textAnchor={anchor}
        fill={black ? '#000' : shape.color}
      >
        {shape.lines.map((line, i) => (
          <tspan
            // biome-ignore lint/suspicious/noArrayIndexKey: linhas fixas
            key={i}
            x={0}
            y={firstBase + i * gap}
          >
            {line}
          </tspan>
        ))}
      </text>
    </g>
  );
}
