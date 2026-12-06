import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Field, FileDrop, Panel, Stat, StatGrid } from '../../../components/ui';
import { downloadText } from '../../../lib/download';
import { formatBytes, formatNumber } from '../../../lib/format';
import { LayerPreview } from './LayerPreview';
import { Preview3D } from './Preview3D';
import type { PipelineResult } from './pipeline';
import {
  DEFAULT_FORM,
  type FormValues,
  type ResolvedSettings,
  resolveSettings,
} from './settings';
import { computeBounds, type Mesh, parseStl } from './stl';
import type { WorkerRequest, WorkerResponse } from './worker';

type FieldSpec = {
  key: keyof FormValues;
  label: string;
  hint?: string;
  decimal?: boolean;
};

const GROUPS: { title: string; fields: FieldSpec[] }[] = [
  {
    title: 'Modelo e mesa',
    fields: [
      { key: 'scale', label: 'Escala (%)', decimal: true },
      { key: 'bedX', label: 'Largura da mesa (mm)', decimal: true },
      { key: 'bedY', label: 'Profundidade da mesa (mm)', decimal: true },
    ],
  },
  {
    title: 'Camadas',
    fields: [
      { key: 'nozzle', label: 'Diâmetro do bico (mm)', decimal: true },
      { key: 'layerHeight', label: 'Altura de camada (mm)', decimal: true },
      {
        key: 'firstLayerHeight',
        label: 'Primeira camada (mm)',
        decimal: true,
      },
      { key: 'perimeters', label: 'Perímetros (paredes)' },
      {
        key: 'infillPercent',
        label: 'Preenchimento (%)',
        hint: 'Linhas retas alternando 45° e −45°.',
        decimal: true,
      },
      { key: 'bottomLayers', label: 'Camadas sólidas embaixo' },
      { key: 'topLayers', label: 'Camadas sólidas em cima' },
    ],
  },
  {
    title: 'Temperaturas',
    fields: [
      {
        key: 'nozzleTemp',
        label: 'Bico (°C)',
        hint: 'PLA: 190 a 220 °C.',
        decimal: true,
      },
      {
        key: 'bedTemp',
        label: 'Mesa (°C)',
        hint: 'PLA: 50 a 65 °C. Use 0 sem mesa aquecida.',
        decimal: true,
      },
    ],
  },
  {
    title: 'Filamento e velocidades',
    fields: [
      {
        key: 'filamentDiameter',
        label: 'Diâmetro do filamento (mm)',
        decimal: true,
      },
      {
        key: 'printSpeed',
        label: 'Velocidade de impressão (mm/s)',
        hint: 'A primeira camada sai na metade da velocidade.',
        decimal: true,
      },
      {
        key: 'travelSpeed',
        label: 'Velocidade de deslocamento (mm/s)',
        decimal: true,
      },
      {
        key: 'retraction',
        label: 'Retração (mm)',
        hint: 'Bowden: 4 a 6 mm. Direct drive: 0,5 a 2 mm.',
        decimal: true,
      },
    ],
  },
];

const PREVIEW_LINES = 40;

function formatDuration(seconds: number): string {
  const total = Math.round(seconds / 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${Math.max(m, 1)} min`;
  return `${h} h ${String(m).padStart(2, '0')} min`;
}

export default function StlParaGcode() {
  const id = useId();
  const [file, setFile] = useState<{ name: string; size: number } | null>(null);
  const [mesh, setMesh] = useState<Mesh | null>(null);
  const [loadError, setLoadError] = useState('');
  const [form, setForm] = useState<FormValues>(DEFAULT_FORM);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<PipelineResult | null>(null);
  const [resultKey, setResultKey] = useState('');
  const [sliceError, setSliceError] = useState('');
  const [layerIndex, setLayerIndex] = useState(0);
  const worker = useRef<Worker | null>(null);

  const { settings, errors } = useMemo(() => resolveSettings(form), [form]);
  const settingsKey = JSON.stringify(settings);
  const stale = result !== null && resultKey !== settingsKey;

  useEffect(() => () => worker.current?.terminate(), []);

  const bounds = useMemo(
    () => (mesh ? computeBounds(mesh.positions) : null),
    [mesh],
  );
  const size = bounds
    ? bounds.max.map((v, i) => (v - bounds.min[i]) * settings.scale)
    : null;

  const reset = () => {
    worker.current?.terminate();
    worker.current = null;
    setBusy(false);
    setResult(null);
    setSliceError('');
  };

  const handleFiles = async (files: File[]) => {
    const [first] = files;
    if (!first) return;
    reset();
    setLoadError('');
    setMesh(null);
    setFile({ name: first.name, size: first.size });
    try {
      setMesh(parseStl(await first.arrayBuffer()));
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : 'Não foi possível ler o arquivo.',
      );
    }
  };

  const slice = (current: ResolvedSettings) => {
    if (!mesh) return;
    worker.current?.terminate();
    const w = new Worker(new URL('./worker.ts', import.meta.url), {
      type: 'module',
    });
    worker.current = w;
    setBusy(true);
    setProgress(0);
    setSliceError('');
    const key = JSON.stringify(current);
    w.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const data = event.data;
      if (data.type === 'progress') {
        setProgress(data.value);
        return;
      }
      if (data.type === 'done') {
        setResult({
          gcode: data.gcode,
          stats: data.stats,
          layers: data.layers,
          warnings: data.warnings,
          size: data.size,
        });
        setResultKey(key);
        setLayerIndex(0);
      } else {
        setSliceError(data.message);
      }
      setBusy(false);
      w.terminate();
      worker.current = null;
    };
    w.onerror = () => {
      setSliceError(
        'O fatiamento falhou. O modelo pode ser grande demais ou ter uma malha muito defeituosa.',
      );
      setBusy(false);
      w.terminate();
      worker.current = null;
    };
    const positions = mesh.positions.slice();
    const request: WorkerRequest = {
      positions,
      settings: current,
      name: mesh.name || file?.name || 'modelo',
    };
    w.postMessage(request, [positions.buffer]);
  };

  const cancel = () => {
    worker.current?.terminate();
    worker.current = null;
    setBusy(false);
  };

  const baseName = (file?.name ?? 'modelo').replace(/\.stl$/i, '');
  const previewText = useMemo(
    () => result?.gcode.split('\n', PREVIEW_LINES).join('\n') ?? '',
    [result],
  );

  return (
    <div className="flex flex-col gap-4">
      <div
        role="note"
        className="rounded-2xl border border-amber/40 bg-amber/10 p-4 text-sm text-text"
      >
        <p className="font-bold text-amber">Fatiador simples</p>
        <p className="mt-1">
          Feito para peças simples: gera perímetros, camadas sólidas em cima e
          embaixo e preenchimento retilíneo. Não faz suportes, pontes,
          brim/raft, nem ajustes finos de qualidade. Para peças com balanços,
          detalhes pequenos ou impressão crítica, use um fatiador completo como
          o PrusaSlicer, o Cura ou o OrcaSlicer. Confira o G-code antes de
          imprimir: as medidas da mesa e as temperaturas precisam bater com a
          sua impressora.
        </p>
      </div>

      <FileDrop
        accept=".stl,model/stl,application/sla"
        onFiles={handleFiles}
        label="Solte um arquivo STL aqui ou clique para escolher"
        hint="STL ASCII ou binário, em milímetros. O arquivo não sai do seu navegador."
      />

      {loadError && (
        <p role="alert" className="text-sm text-danger">
          {loadError}
        </p>
      )}

      {mesh && file && size && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="Modelo">
            <Preview3D positions={mesh.positions} />
            <div className="mt-3">
              <StatGrid>
                <Stat
                  label="Largura × profundidade"
                  value={`${formatNumber(size[0], 1)} × ${formatNumber(size[1], 1)}`}
                  hint="mm"
                />
                <Stat
                  label="Altura"
                  value={formatNumber(size[2], 1)}
                  hint="mm"
                />
                <Stat
                  label="Triângulos"
                  value={formatNumber(mesh.triangleCount, 0)}
                  hint={`STL ${mesh.format === 'ascii' ? 'ASCII' : 'binário'}, ${formatBytes(file.size)}`}
                />
              </StatGrid>
            </div>
            {(size[0] > settings.bedX || size[1] > settings.bedY) && (
              <p role="alert" className="mt-3 text-sm text-danger">
                O modelo não cabe na mesa de {formatNumber(settings.bedX, 0)} ×{' '}
                {formatNumber(settings.bedY, 0)} mm. Reduza a escala.
              </p>
            )}
            {size[0] < 1 && size[1] < 1 && (
              <p className="mt-3 text-sm text-amber">
                O modelo é minúsculo. Ele pode ter sido exportado em metros:
                tente escala 1000%.
              </p>
            )}
          </Panel>

          <Panel title="Parâmetros">
            <form
              className="flex flex-col gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                if (!errors.length) slice(settings);
              }}
            >
              {GROUPS.map((group) => (
                <fieldset
                  key={group.title}
                  className="m-0 grid grid-cols-1 gap-3 border-0 p-0 sm:grid-cols-2"
                >
                  <legend className="mb-2 text-sm font-bold text-cyan">
                    {group.title}
                  </legend>
                  {group.fields.map((field) => (
                    <Field
                      key={field.key}
                      label={field.label}
                      htmlFor={`${id}-${field.key}`}
                      hint={field.hint}
                    >
                      <input
                        id={`${id}-${field.key}`}
                        className="input"
                        inputMode={field.decimal ? 'decimal' : 'numeric'}
                        value={form[field.key]}
                        onChange={(event) =>
                          setForm((prev) => ({
                            ...prev,
                            [field.key]: event.target.value,
                          }))
                        }
                      />
                    </Field>
                  ))}
                </fieldset>
              ))}

              <p className="text-xs text-muted">
                Largura de extrusão: {formatNumber(settings.lineWidth, 2)} mm
                (bico × 1,125).
              </p>

              {errors.length > 0 && (
                <ul role="alert" className="list-disc pl-5 text-sm text-danger">
                  {errors.map((error) => (
                    <li key={error}>{error}</li>
                  ))}
                </ul>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={busy || errors.length > 0}
                >
                  {busy ? 'Fatiando…' : 'Gerar G-code'}
                </button>
                {busy && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={cancel}
                  >
                    Cancelar
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-ghost"
                  disabled={busy}
                  onClick={() => setForm(DEFAULT_FORM)}
                >
                  Restaurar padrões
                </button>
              </div>
              <div aria-live="polite" className="text-sm text-muted">
                {busy && (
                  <div className="flex items-center gap-3">
                    <progress
                      className="h-2 w-full accent-cyan"
                      max={1}
                      value={progress}
                      aria-label="Progresso do fatiamento"
                    />
                    <span>{formatNumber(progress * 100, 0)}%</span>
                  </div>
                )}
                {stale && !busy && (
                  <p className="text-amber">
                    Os parâmetros mudaram. Gere o G-code de novo para atualizar.
                  </p>
                )}
              </div>
              {sliceError && (
                <p role="alert" className="text-sm text-danger">
                  {sliceError}
                </p>
              )}
            </form>
          </Panel>
        </div>
      )}

      {result && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel
            title="G-code"
            actions={
              <button
                type="button"
                className="btn btn-primary"
                onClick={() =>
                  downloadText(
                    result.gcode,
                    `${baseName}.gcode`,
                    'text/x-gcode',
                  )
                }
              >
                Baixar .gcode
              </button>
            }
          >
            <div aria-live="polite">
              <StatGrid>
                <Stat
                  label="Tempo estimado"
                  value={formatDuration(result.stats.seconds)}
                  highlight
                />
                <Stat
                  label="Filamento"
                  value={`${formatNumber(result.stats.filamentMm / 1000, 2)} m`}
                  hint={`${formatNumber(settings.filamentDiameter, 2)} mm de diâmetro`}
                />
                <Stat
                  label="Peso (PLA)"
                  value={`${formatNumber(result.stats.grams, 1)} g`}
                  hint="densidade 1,24 g/cm³"
                />
                <Stat
                  label="Camadas"
                  value={formatNumber(result.stats.layers, 0)}
                  hint={formatBytes(result.gcode.length)}
                />
              </StatGrid>
            </div>
            {result.warnings.length > 0 && (
              <ul className="mt-3 list-disc pl-5 text-sm text-amber">
                {result.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-xs text-muted">
              O tempo é uma estimativa grosseira: não considera acelerações da
              impressora.
            </p>
            <h3 className="mt-4 mb-2 text-sm font-bold text-text">
              Primeiras {PREVIEW_LINES} linhas
            </h3>
            <pre className="max-h-80 overflow-auto rounded-xl border border-line bg-bg p-3 font-mono text-xs text-muted">
              {previewText}
            </pre>
          </Panel>

          <Panel title="Camadas">
            {result.layers.length > 0 ? (
              <LayerPreview
                layers={result.layers}
                index={Math.min(layerIndex, result.layers.length - 1)}
                onIndex={setLayerIndex}
              />
            ) : (
              <p className="text-sm text-muted">Nenhuma camada gerada.</p>
            )}
          </Panel>
        </div>
      )}
    </div>
  );
}
