import { type DragEvent, useEffect, useId, useRef, useState } from 'react';
import { FileDrop, Panel, Stat, StatGrid } from '../../../components/ui';
import { downloadBlob } from '../../../lib/download';
import { formatBytes, formatNumber } from '../../../lib/format';
import {
  describePages,
  flattenRanges,
  parseRanges,
} from '../_shared/doc-page-ranges';
import {
  closePdf,
  openPdf,
  pdfErrorMessage,
  renderPageThumbnail,
} from '../_shared/doc-pdfjs';
import { mergedName, moveItem } from './lib';
import type { MergeRequest, MergeResponse } from './worker';

interface Item {
  id: string;
  file: File;
  pages: number | null;
  thumb: string | null;
  error: string | null;
  selection: string;
}

let counter = 0;
const nextId = () => {
  counter += 1;
  return `pdf-${counter}`;
};

function selectionOf(item: Item): { pages?: number[]; error?: string } {
  if (!item.selection.trim() || item.pages === null) return {};
  const result = parseRanges(item.selection, item.pages);
  if (!result.ok) return { error: result.error };
  return { pages: flattenRanges(result.ranges) };
}

export default function JuntarPdf() {
  const id = useId();
  const [items, setItems] = useState<Item[]>([]);
  const [dragging, setDragging] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const workerRef = useRef<Worker | null>(null);

  useEffect(() => () => workerRef.current?.terminate(), []);

  const update = (itemId: string, patch: Partial<Item>) =>
    setItems((list) =>
      list.map((item) => (item.id === itemId ? { ...item, ...patch } : item)),
    );

  const addFiles = (files: File[]) => {
    const pdfs = files.filter(
      (file) =>
        file.type === 'application/pdf' || /\.pdf$/i.test(file.name ?? ''),
    );
    if (pdfs.length < files.length) {
      setError('Alguns arquivos foram ignorados porque não são PDF.');
    } else {
      setError('');
    }
    const fresh = pdfs.map<Item>((file) => ({
      id: nextId(),
      file,
      pages: null,
      thumb: null,
      error: null,
      selection: '',
    }));
    setItems((list) => [...list, ...fresh]);
    setStatus(
      `${fresh.length} ${fresh.length === 1 ? 'arquivo adicionado' : 'arquivos adicionados'}.`,
    );
    for (const item of fresh) {
      (async () => {
        try {
          const doc = await openPdf(await item.file.arrayBuffer());
          update(item.id, { pages: doc.numPages });
          const thumb = await renderPageThumbnail(doc, 1, 120);
          update(item.id, { thumb });
          await closePdf(doc);
        } catch (err) {
          update(item.id, { error: pdfErrorMessage(err) });
        }
      })();
    }
  };

  const move = (from: number, to: number) => {
    setItems((list) => moveItem(list, from, to));
    setStatus(`Arquivo movido para a posição ${to + 1}.`);
  };

  const remove = (itemId: string) =>
    setItems((list) => list.filter((item) => item.id !== itemId));

  const valid = items.filter((item) => !item.error);
  const selectionErrors = valid
    .map((item) => ({ item, sel: selectionOf(item) }))
    .filter(({ sel }) => sel.error);
  const totalPages = valid.reduce((sum, item) => {
    const sel = selectionOf(item);
    return sum + (sel.pages ? sel.pages.length : (item.pages ?? 0));
  }, 0);
  const totalSize = valid.reduce((sum, item) => sum + item.file.size, 0);
  const loading = items.some((item) => item.pages === null && !item.error);
  const canMerge =
    valid.length >= 2 ||
    (valid.length === 1 && Boolean(selectionOf(valid[0]).pages));

  const merge = async () => {
    setError('');
    setBusy(true);
    setProgress('Lendo arquivos…');
    try {
      const sources = await Promise.all(
        valid.map(async (item) => ({
          bytes: await item.file.arrayBuffer(),
          pages: selectionOf(item).pages,
        })),
      );
      workerRef.current?.terminate();
      const worker = new Worker(new URL('./worker.ts', import.meta.url), {
        type: 'module',
      });
      workerRef.current = worker;
      const bytes = await new Promise<Uint8Array>((resolve, reject) => {
        worker.onmessage = (event: MessageEvent<MergeResponse>) => {
          const data = event.data;
          if (data.type === 'progress') {
            setProgress(`Juntando ${data.done} de ${data.total}…`);
          } else if (data.type === 'done') {
            resolve(data.bytes);
          } else {
            reject(
              new Error(
                data.encrypted
                  ? 'Um dos PDFs está protegido por senha ou criptografado. Remova a proteção e tente de novo.'
                  : `Não foi possível juntar os arquivos: ${data.message}`,
              ),
            );
          }
        };
        worker.onerror = () =>
          reject(new Error('O processamento falhou no navegador.'));
        worker.postMessage(
          {
            sources,
          } satisfies MergeRequest,
          sources.map((source) => source.bytes as ArrayBuffer),
        );
      });
      worker.terminate();
      workerRef.current = null;
      downloadBlob(
        new Blob([bytes as BlobPart], { type: 'application/pdf' }),
        mergedName(valid[0]?.file.name),
      );
      setStatus(`PDF gerado com ${formatNumber(totalPages)} páginas.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
      setProgress('');
    }
  };

  const onDragStart = (index: number) => (event: DragEvent<HTMLLIElement>) => {
    setDragging(index);
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(index));
  };
  const onDragOver = (index: number) => (event: DragEvent<HTMLLIElement>) => {
    if (dragging === null) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    setOverIndex(index);
  };
  const onDrop = (index: number) => (event: DragEvent<HTMLLIElement>) => {
    if (dragging === null) return;
    event.preventDefault();
    event.stopPropagation();
    move(dragging, index);
    setDragging(null);
    setOverIndex(null);
  };

  return (
    <div className="grid gap-4">
      <Panel title="Arquivos">
        <FileDrop
          accept="application/pdf,.pdf"
          multiple
          onFiles={addFiles}
          label="Solte os PDFs aqui ou clique para escolher"
          hint="Você pode adicionar mais arquivos depois. Nada é enviado: tudo acontece no seu navegador."
        />
        {items.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted">
              Arraste os cartões ou use as setas para mudar a ordem.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-ghost !min-h-9 !px-3 text-sm"
                onClick={() =>
                  setItems((list) =>
                    [...list].sort((a, b) =>
                      a.file.name.localeCompare(b.file.name, 'pt-BR', {
                        numeric: true,
                      }),
                    ),
                  )
                }
              >
                Ordenar por nome
              </button>
              <button
                type="button"
                className="btn btn-ghost !min-h-9 !px-3 text-sm"
                onClick={() => setItems((list) => [...list].reverse())}
              >
                Inverter ordem
              </button>
              <button
                type="button"
                className="btn btn-ghost !min-h-9 !px-3 text-sm"
                onClick={() => setItems([])}
              >
                Limpar
              </button>
            </div>
          </div>
        )}
        <ol className="mt-3 grid gap-2" aria-label="Ordem dos arquivos">
          {items.map((item, index) => {
            const sel = selectionOf(item);
            const selId = `${id}-sel-${item.id}`;
            return (
              <li
                key={item.id}
                draggable
                onDragStart={onDragStart(index)}
                onDragOver={onDragOver(index)}
                onDrop={onDrop(index)}
                onDragEnd={() => {
                  setDragging(null);
                  setOverIndex(null);
                }}
                className={`flex flex-wrap items-center gap-3 rounded-xl border bg-bg p-2 sm:flex-nowrap ${
                  overIndex === index && dragging !== index
                    ? 'border-cyan'
                    : 'border-line'
                } ${dragging === index ? 'opacity-50' : ''}`}
              >
                <span
                  aria-hidden="true"
                  className="cursor-grab select-none px-1 text-muted"
                  title="Arraste para reordenar"
                >
                  ⋮⋮
                </span>
                <span className="w-6 text-center font-mono text-sm text-muted">
                  {index + 1}
                </span>
                <div className="flex h-16 w-12 shrink-0 items-center justify-center overflow-hidden rounded border border-line bg-surface-2">
                  {item.thumb ? (
                    <img
                      src={item.thumb}
                      alt={`Primeira página de ${item.file.name}`}
                      className="max-h-full max-w-full"
                    />
                  ) : (
                    <span className="text-[10px] text-muted">PDF</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p
                    className="truncate font-medium text-text"
                    title={item.file.name}
                  >
                    {item.file.name}
                  </p>
                  <p className="text-xs text-muted">
                    {formatBytes(item.file.size)}
                    {item.pages !== null &&
                      ` · ${item.pages} ${item.pages === 1 ? 'página' : 'páginas'}`}
                    {item.pages === null && !item.error && ' · lendo…'}
                  </p>
                  {item.error && (
                    <p className="text-xs text-danger">
                      {item.error} Este arquivo será ignorado.
                    </p>
                  )}
                  {!item.error && item.pages !== null && (
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <label htmlFor={selId} className="text-xs text-muted">
                        Páginas
                      </label>
                      <input
                        id={selId}
                        className="input !min-h-8 !py-1 w-40 text-sm"
                        placeholder="todas"
                        value={item.selection}
                        aria-invalid={Boolean(sel.error)}
                        onChange={(e) =>
                          update(item.id, { selection: e.target.value })
                        }
                      />
                      {sel.error && (
                        <span className="text-xs text-danger">{sel.error}</span>
                      )}
                      {sel.pages && (
                        <span className="text-xs text-muted">
                          {describePages(sel.pages)}
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    className="btn btn-ghost !min-h-9 !px-2"
                    disabled={index === 0}
                    onClick={() => move(index, index - 1)}
                    aria-label={`Subir ${item.file.name}`}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost !min-h-9 !px-2"
                    disabled={index === items.length - 1}
                    onClick={() => move(index, index + 1)}
                    aria-label={`Descer ${item.file.name}`}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost !min-h-9 !px-2"
                    onClick={() => remove(item.id)}
                    aria-label={`Remover ${item.file.name}`}
                  >
                    ✕
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
        <p className="sr-only" aria-live="polite">
          {status}
        </p>
      </Panel>

      <Panel title="Resultado">
        <StatGrid>
          <Stat label="Arquivos" value={formatNumber(valid.length)} />
          <Stat label="Páginas" value={formatNumber(totalPages)} highlight />
          <Stat label="Tamanho somado" value={formatBytes(totalSize)} />
        </StatGrid>
        <p className="mt-3 text-xs text-muted">
          No campo Páginas você pode escolher só parte de um arquivo, por
          exemplo "1-3, 5". Deixe em branco para usar todas. Links internos,
          marcadores e formulários dos PDFs originais podem não ser mantidos.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="btn btn-primary"
            disabled={
              busy || loading || !canMerge || selectionErrors.length > 0
            }
            onClick={merge}
          >
            {busy ? 'Juntando…' : 'Juntar e baixar PDF'}
          </button>
          <span className="text-sm text-muted" aria-live="polite">
            {progress ||
              (loading
                ? 'Lendo os arquivos…'
                : valid.length < 2 && !canMerge
                  ? 'Adicione pelo menos dois PDFs.'
                  : '')}
          </span>
        </div>
        {error && (
          <p role="alert" className="mt-3 text-sm text-danger">
            {error}
          </p>
        )}
      </Panel>
    </div>
  );
}
