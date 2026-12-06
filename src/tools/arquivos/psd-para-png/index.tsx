import { useEffect, useMemo, useRef, useState } from 'react';
import {
  FileDrop,
  Panel,
  Segmented,
  Stat,
  StatGrid,
} from '../../../components/ui';
import { downloadBlob } from '../../../lib/download';
import { formatBytes, formatNumber } from '../../../lib/format';
import {
  canvasToPng,
  composeLayers,
  layerCanvases,
  pixelsToCanvas,
} from './compose';
import type { PsdFailure, PsdResult } from './psd.worker';
import {
  COLOR_MODES,
  isUniform,
  type LayerNode,
  layerPaths,
  sanitizeFileName,
} from './psd-lib';

type Source = 'arquivo' | 'camadas';
type LayerSize = 'camada' | 'documento';

const CHECKER =
  'repeating-conic-gradient(#d4d4dc 0% 25%, #ffffff 0% 50%) 50% / 16px 16px';

function readInWorker(buffer: ArrayBuffer): Promise<PsdResult> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./psd.worker.ts', import.meta.url), {
      type: 'module',
    });
    worker.onmessage = (event: MessageEvent<PsdResult | PsdFailure>) => {
      worker.terminate();
      if (event.data.ok) resolve(event.data);
      else reject(new Error(event.data.message));
    };
    worker.onerror = (event) => {
      worker.terminate();
      reject(new Error(event.message || 'Falha no worker'));
    };
    worker.postMessage(buffer, [buffer]);
  });
}

export default function PsdParaPng() {
  const [file, setFile] = useState<File | null>(null);
  const [psd, setPsd] = useState<PsdResult | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [source, setSource] = useState<Source>('arquivo');
  const [layerSize, setLayerSize] = useState<LayerSize>('camada');
  const [status, setStatus] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');

  const handleFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setFile(f);
    setPsd(null);
    setError('');
    setStatus('');
    setLoading(true);
    try {
      const head = new Uint8Array(await f.slice(0, 4).arrayBuffer());
      if (String.fromCharCode(...head) !== '8BPS') {
        throw new Error('assinatura');
      }
      const result = await readInWorker(await f.arrayBuffer());
      const compositeOk = !!result.composite && !isUniform(result.composite);
      const hasLayers = result.nodes.some((n) => n.pixels);
      setSource(compositeOk || !hasLayers ? 'arquivo' : 'camadas');
      setPsd(result);
    } catch (err) {
      setError(
        err instanceof Error && err.message === 'assinatura'
          ? 'Este arquivo não parece ser um PSD/PSB do Photoshop.'
          : `Não consegui ler este PSD${
              err instanceof Error ? ` (${err.message})` : ''
            }. Arquivos CMYK, de 32 bits ou muito grandes podem falhar.`,
      );
    } finally {
      setLoading(false);
    }
  };

  const canvases = useMemo(
    () =>
      psd ? layerCanvases(psd.nodes) : new Map<number, HTMLCanvasElement>(),
    [psd],
  );

  const compositeLooksEmpty = psd
    ? !psd.composite || isUniform(psd.composite)
    : false;
  const hasLayerPixels = canvases.size > 0;

  const finalCanvas = useMemo(() => {
    if (!psd) return null;
    try {
      if (source === 'arquivo' && psd.composite) {
        return pixelsToCanvas(psd.composite, psd.width, psd.height);
      }
      return composeLayers(
        psd.nodes,
        psd.rootIds,
        canvases,
        psd.width,
        psd.height,
      );
    } catch {
      return null;
    }
  }, [psd, source, canvases]);

  useEffect(() => {
    if (!finalCanvas) {
      setPreviewUrl('');
      return;
    }
    let url = '';
    let cancelled = false;
    canvasToPng(finalCanvas)
      .then((blob) => {
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setPreviewUrl(url);
      })
      .catch(() => setPreviewUrl(''));
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [finalCanvas]);

  const baseName = file
    ? sanitizeFileName(file.name.replace(/\.(psd|psb)$/i, ''), 'imagem')
    : 'imagem';

  const downloadComposite = async () => {
    if (!finalCanvas) return;
    downloadBlob(await canvasToPng(finalCanvas), `${baseName}.png`);
  };

  const layerPng = async (node: LayerNode): Promise<Blob | null> => {
    const canvas = canvases.get(node.id);
    if (!canvas || !psd) return null;
    if (layerSize === 'camada') return canvasToPng(canvas);
    const full = document.createElement('canvas');
    full.width = psd.width;
    full.height = psd.height;
    full.getContext('2d')?.drawImage(canvas, node.left, node.top);
    return canvasToPng(full);
  };

  const paths = useMemo(
    () => (psd ? layerPaths(psd.nodes) : new Map<number, string>()),
    [psd],
  );

  const downloadLayer = async (node: LayerNode) => {
    const blob = await layerPng(node);
    if (blob) {
      downloadBlob(blob, `${baseName} - ${sanitizeFileName(node.name)}.png`);
    }
  };

  const downloadZip = async (onlyVisible: boolean) => {
    if (!psd) return;
    const { zipSync } = await import('fflate');
    const files: Record<string, [Uint8Array, { level: 0 }]> = {};
    const list = psd.nodes.filter(
      (n) => canvases.has(n.id) && (!onlyVisible || n.visible),
    );
    for (let i = 0; i < list.length; i++) {
      setStatus(`Gerando PNG ${i + 1} de ${list.length}…`);
      const blob = await layerPng(list[i]);
      const path = paths.get(list[i].id);
      if (blob && path) {
        files[path] = [new Uint8Array(await blob.arrayBuffer()), { level: 0 }];
      }
    }
    setStatus('Compactando…');
    const zip = zipSync(files);
    downloadBlob(
      new Blob([zip as BlobPart], { type: 'application/zip' }),
      `${baseName} - camadas.zip`,
    );
    setStatus(`${formatNumber(Object.keys(files).length, 0)} camadas no zip.`);
  };

  const layerCount = psd ? psd.nodes.filter((n) => !n.isGroup).length : 0;
  const groupCount = psd ? psd.nodes.filter((n) => n.isGroup).length : 0;

  return (
    <div className="grid gap-4">
      <Panel>
        <FileDrop
          accept=".psd,.psb,image/vnd.adobe.photoshop"
          onFiles={handleFile}
          label="Solte um arquivo PSD aqui ou clique para escolher"
          hint="O arquivo é aberto no seu navegador e não é enviado para lugar nenhum."
        />
        {loading && (
          <p className="mt-3 text-sm text-muted" aria-live="polite">
            Abrindo o PSD… arquivos grandes podem levar alguns segundos.
          </p>
        )}
        {error && (
          <p className="mt-3 text-sm text-danger" role="alert">
            {error}
          </p>
        )}
      </Panel>

      {psd && (
        <>
          <Panel title="Imagem">
            <StatGrid>
              <Stat
                label="Dimensões"
                value={`${formatNumber(psd.width, 0)} × ${formatNumber(psd.height, 0)} px`}
                highlight
              />
              <Stat
                label="Modo de cor"
                value={COLOR_MODES[psd.colorMode] ?? `Modo ${psd.colorMode}`}
                hint={`${psd.bitsPerChannel} bits por canal`}
              />
              <Stat
                label="Camadas"
                value={formatNumber(layerCount, 0)}
                hint={
                  groupCount
                    ? `${formatNumber(groupCount, 0)} grupos`
                    : undefined
                }
              />
              <Stat
                label="Arquivo"
                value={file ? formatBytes(file.size) : '—'}
              />
            </StatGrid>

            {compositeLooksEmpty && hasLayerPixels && (
              <p className="mt-3 text-sm text-amber">
                Este arquivo não traz uma imagem composta utilizável
                (provavelmente foi salvo sem "Maximizar compatibilidade").
                Mostramos a imagem recomposta a partir das camadas visíveis.
              </p>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-3">
              {hasLayerPixels && psd.composite && (
                <Segmented
                  label="Origem da imagem"
                  value={source}
                  options={[
                    { value: 'arquivo', label: 'Composta do arquivo' },
                    { value: 'camadas', label: 'Recompor pelas camadas' },
                  ]}
                  onChange={setSource}
                />
              )}
              <button
                type="button"
                className="btn btn-primary"
                onClick={downloadComposite}
                disabled={!finalCanvas}
              >
                Baixar PNG
              </button>
            </div>
            {source === 'camadas' && (
              <p className="mt-2 text-xs text-muted">
                A recomposição respeita visibilidade, opacidade, máscaras de
                camada e os modos de mesclagem comuns, mas não aplica efeitos
                (sombra, traçado…), camadas de ajuste nem máscaras de recorte.
              </p>
            )}

            <div
              className="mt-4 flex justify-center overflow-hidden rounded-xl border border-line"
              style={{ background: CHECKER }}
            >
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt={`Prévia de ${file?.name ?? 'PSD'}`}
                  className="h-auto max-h-[70vh] w-auto max-w-full object-contain"
                />
              ) : (
                <p className="p-6 text-sm text-neutral-700">Gerando prévia…</p>
              )}
            </div>
          </Panel>

          {psd.nodes.length > 0 && (
            <Panel
              title="Camadas"
              actions={
                hasLayerPixels && (
                  <>
                    <button
                      type="button"
                      className="btn btn-ghost !min-h-9 !px-3 text-sm"
                      onClick={() => downloadZip(true)}
                    >
                      Zip das visíveis
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost !min-h-9 !px-3 text-sm"
                      onClick={() => downloadZip(false)}
                    >
                      Baixar todas (zip)
                    </button>
                  </>
                )
              }
            >
              <div className="mb-3 flex flex-wrap items-center gap-2 text-sm text-muted">
                <span>PNG de cada camada:</span>
                <Segmented
                  label="Tamanho do PNG de cada camada"
                  value={layerSize}
                  options={[
                    { value: 'camada', label: 'Só o conteúdo' },
                    { value: 'documento', label: 'Tamanho do documento' },
                  ]}
                  onChange={setLayerSize}
                />
              </div>
              {status && (
                <p className="mb-2 text-sm text-muted" aria-live="polite">
                  {status}
                </p>
              )}
              <ul className="divide-y divide-line rounded-xl border border-line bg-bg">
                {psd.nodes.map((node) => (
                  <LayerRow
                    key={node.id}
                    node={node}
                    canvas={canvases.get(node.id)}
                    onDownload={() => downloadLayer(node)}
                  />
                ))}
              </ul>
            </Panel>
          )}

          <p className="text-xs text-muted">
            Limitações: efeitos de camada, camadas de ajuste, objetos
            inteligentes e máscaras de recorte não são renderizados nas camadas
            individuais. Arquivos de 16 ou 32 bits são convertidos para 8 bits;
            CMYK e Lab são convertidos de forma aproximada.
          </p>
        </>
      )}
    </div>
  );
}

function LayerRow({
  node,
  canvas,
  onDownload,
}: {
  node: LayerNode;
  canvas?: HTMLCanvasElement;
  onDownload: () => void;
}) {
  const thumb = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const target = thumb.current;
    const ctx = target?.getContext('2d');
    if (!target || !ctx || !canvas) return;
    const scale = Math.min(48 / canvas.width, 48 / canvas.height, 1);
    const w = canvas.width * scale;
    const h = canvas.height * scale;
    ctx.clearRect(0, 0, 48, 48);
    ctx.drawImage(canvas, (48 - w) / 2, (48 - h) / 2, w, h);
  }, [canvas]);

  return (
    <li
      className={`flex items-center gap-3 px-3 py-2 ${node.visible ? '' : 'opacity-60'}`}
      style={{ paddingLeft: `${0.75 + node.depth * 1.25}rem` }}
    >
      {node.isGroup ? (
        <span
          aria-hidden="true"
          className="flex size-12 shrink-0 items-center justify-center rounded-lg border border-line bg-surface-2 text-xs text-muted"
        >
          Grupo
        </span>
      ) : (
        <canvas
          ref={thumb}
          width={48}
          height={48}
          className="size-12 shrink-0 rounded-lg border border-line"
          style={{ background: CHECKER }}
        />
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-text">{node.name}</p>
        <p className="text-xs text-muted">
          {[
            node.isGroup
              ? `${formatNumber(node.children.length, 0)} itens`
              : `${formatNumber(node.width, 0)} × ${formatNumber(node.height, 0)} px`,
            node.hidden ? 'oculta' : null,
            node.opacity < 1
              ? `opacidade ${formatNumber(node.opacity * 100, 0)}%`
              : null,
            node.blendMode !== 'normal' && node.blendMode !== 'pass through'
              ? node.blendMode
              : null,
            ...node.notes,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
      </div>
      {!node.isGroup && (
        <button
          type="button"
          className="btn btn-ghost !min-h-9 !px-3 text-sm"
          onClick={onDownload}
          disabled={!canvas}
          aria-label={`Baixar PNG da camada ${node.name}`}
        >
          PNG
        </button>
      )}
    </li>
  );
}
