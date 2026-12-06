/**
 * Ferramenta de imagens em lote: recebe vários arquivos, aplica `process` em
 * cada um (de novo sempre que `settingsKey` muda) e mostra antes/depois,
 * tamanhos, download individual e em .zip.
 */
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { FileDrop, Panel, Stat, StatGrid } from '../../../components/ui';
import { downloadBlob } from '../../../lib/download';
import { formatBytes } from '../../../lib/format';
import { type DecodedImage, decodeImage, zipFiles } from './img-canvas';
import { savingsPercent, uniqueNames } from './img-core';
import {
  ComparePreview,
  checkerStyle,
  dims,
  ErrorNote,
  Spinner,
  savingsLabel,
} from './img-ui';

export interface BatchSource {
  file: File;
  image: DecodedImage;
}

export interface BatchResult {
  blob: Blob;
  width: number;
  height: number;
  name: string;
}

interface Item {
  id: number;
  file: File;
  url: string;
  image?: DecodedImage;
  loadError?: string;
  doneKey?: string;
  error?: string;
  result?: BatchResult & { url: string };
}

let nextId = 1;

export function ImgBatchTool({
  accept,
  dropHint,
  settings,
  settingsKey,
  process,
  zipName,
  showSavings = false,
  typeWarning,
}: {
  accept: string;
  dropHint?: string;
  /** Painel de opções. Recebe as dimensões da primeira imagem. */
  settings: (first?: { width: number; height: number }) => ReactNode;
  /** Muda sempre que alguma opção muda (dispara reprocessamento). */
  settingsKey: string;
  process: (source: BatchSource) => Promise<BatchResult>;
  zipName: string;
  showSavings?: boolean;
  /** Aviso opcional para arquivos de tipo inesperado. */
  typeWarning?: (file: File) => string | null;
}) {
  const [items, setItems] = useState<Item[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [tick, setTick] = useState(0);
  const [zipping, setZipping] = useState(false);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const processRef = useRef(process);
  processRef.current = process;
  const keyRef = useRef(settingsKey);
  keyRef.current = settingsKey;
  const busy = useRef(false);

  // Libera memória ao sair da página.
  useEffect(
    () => () => {
      for (const item of itemsRef.current) release(item);
    },
    [],
  );

  // Processa um item pendente por vez; o efeito roda de novo a cada resultado.
  // biome-ignore lint/correctness/useExhaustiveDependencies: tick força nova rodada após resultado obsoleto
  useEffect(() => {
    if (busy.current) return;
    const next = items.find(
      (item) => item.image && item.doneKey !== settingsKey,
    );
    if (!next?.image) return;
    const key = settingsKey;
    const image = next.image;
    const timer = setTimeout(async () => {
      busy.current = true;
      let result: BatchResult | null = null;
      let error: string | undefined;
      try {
        result = await processRef.current({ file: next.file, image });
      } catch (e) {
        error = e instanceof Error ? e.message : 'Falha ao processar a imagem.';
      }
      busy.current = false;
      const alive = itemsRef.current.some((item) => item.id === next.id);
      if (keyRef.current !== key || !alive) {
        setTick((t) => t + 1);
        return;
      }
      const url = result ? URL.createObjectURL(result.blob) : undefined;
      const previous = itemsRef.current.find((item) => item.id === next.id);
      if (previous?.result) URL.revokeObjectURL(previous.result.url);
      setItems((prev) =>
        prev.map((item) =>
          item.id === next.id
            ? {
                ...item,
                doneKey: key,
                error,
                result: result && url ? { ...result, url } : undefined,
              }
            : item,
        ),
      );
    }, 180);
    return () => clearTimeout(timer);
  }, [items, settingsKey, tick]);

  const addFiles = (files: File[]) => {
    const fresh: Item[] = files.map((file) => ({
      id: nextId++,
      file,
      url: URL.createObjectURL(file),
    }));
    setItems((prev) => [...prev, ...fresh]);
    setSelectedId((current) => current ?? fresh[0]?.id ?? null);
    for (const item of fresh) {
      decodeImage(item.file)
        .then((image) => {
          if (!itemsRef.current.some((i) => i.id === item.id)) {
            image.close();
            return;
          }
          setItems((prev) =>
            prev.map((i) => (i.id === item.id ? { ...i, image } : i)),
          );
        })
        .catch((e: Error) =>
          setItems((prev) =>
            prev.map((i) =>
              i.id === item.id ? { ...i, loadError: e.message } : i,
            ),
          ),
        );
    }
  };

  const remove = (id: number) => {
    const item = items.find((i) => i.id === id);
    if (item) release(item);
    const rest = items.filter((i) => i.id !== id);
    setItems(rest);
    if (selectedId === id) setSelectedId(rest[0]?.id ?? null);
  };

  const clear = () => {
    for (const item of items) release(item);
    setItems([]);
    setSelectedId(null);
  };

  const ready = items.filter(
    (item) => item.result && item.doneKey === settingsKey,
  );
  const pending = items.filter(
    (item) => !item.loadError && item.doneKey !== settingsKey,
  ).length;
  const doneResults = items.filter(
    (item) => item.result && item.doneKey === settingsKey && !item.error,
  );
  const totalBefore = doneResults.reduce((sum, i) => sum + i.file.size, 0);
  const totalAfter = doneResults.reduce(
    (sum, i) => sum + (i.result?.blob.size ?? 0),
    0,
  );

  const downloadZip = async () => {
    setZipping(true);
    try {
      const names = uniqueNames(ready.map((item) => item.result?.name ?? ''));
      const blob = await zipFiles(
        ready.map((item, index) => ({
          name: names[index],
          blob: item.result?.blob as Blob,
        })),
      );
      downloadBlob(blob, zipName);
    } finally {
      setZipping(false);
    }
  };

  const selected = items.find((item) => item.id === selectedId) ?? items[0];
  const first = items.find((item) => item.image)?.image;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
      <div className="flex flex-col gap-4">
        <Panel title="Imagens">
          <FileDrop
            accept={accept}
            multiple
            onFiles={addFiles}
            label={
              items.length ? 'Adicionar mais imagens' : 'Solte as imagens aqui'
            }
            hint={dropHint ?? 'Ou clique para escolher. Pode mandar várias.'}
          />
        </Panel>
        <Panel title="Opções">
          <div className="flex flex-col gap-4">
            {settings(
              first ? { width: first.width, height: first.height } : undefined,
            )}
          </div>
        </Panel>
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        <Panel title="Antes e depois">
          {selected ? (
            <SelectedPreview
              item={selected}
              current={selected.doneKey === settingsKey}
              showSavings={showSavings}
            />
          ) : (
            <div
              className="flex h-64 items-center justify-center rounded-xl border border-dashed border-line px-4 text-center text-sm text-muted"
              style={checkerStyle}
            >
              Escolha uma ou mais imagens para ver a prévia.
            </div>
          )}
        </Panel>

        {items.length > 0 && (
          <Panel
            title={items.length === 1 ? '1 imagem' : `${items.length} imagens`}
            actions={
              <>
                {items.length > 1 && (
                  <button
                    type="button"
                    className="btn btn-primary !min-h-9 text-sm"
                    disabled={pending > 0 || ready.length === 0 || zipping}
                    onClick={downloadZip}
                  >
                    {zipping ? 'Gerando .zip…' : 'Baixar todas (.zip)'}
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-ghost !min-h-9 text-sm"
                  onClick={clear}
                >
                  Limpar
                </button>
              </>
            }
          >
            <div aria-live="polite" className="mb-4">
              {pending > 0 ? (
                <Spinner
                  label={`Processando ${pending} de ${items.filter((i) => !i.loadError).length}…`}
                />
              ) : (
                doneResults.length > 0 && (
                  <StatGrid>
                    <Stat label="Antes" value={formatBytes(totalBefore)} />
                    <Stat label="Depois" value={formatBytes(totalAfter)} />
                    <Stat
                      label={totalAfter <= totalBefore ? 'Economia' : 'Aumento'}
                      value={savingsLabel(
                        savingsPercent(totalBefore, totalAfter),
                      )}
                      hint={`${formatBytes(Math.abs(totalBefore - totalAfter))} de diferença`}
                      highlight
                    />
                  </StatGrid>
                )
              )}
            </div>
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {items.map((item) => (
                <ItemRow
                  key={item.id}
                  item={item}
                  current={item.doneKey === settingsKey}
                  selected={item.id === selected?.id}
                  warning={typeWarning?.(item.file) ?? null}
                  onSelect={() => setSelectedId(item.id)}
                  onRemove={() => remove(item.id)}
                />
              ))}
            </ul>
          </Panel>
        )}
      </div>
    </div>
  );
}

function release(item: Item) {
  URL.revokeObjectURL(item.url);
  if (item.result) URL.revokeObjectURL(item.result.url);
  item.image?.close();
}

function SelectedPreview({
  item,
  current,
  showSavings,
}: {
  item: Item;
  current: boolean;
  showSavings: boolean;
}) {
  if (item.loadError) return <ErrorNote>{item.loadError}</ErrorNote>;
  if (!item.image) return <Spinner label="Abrindo imagem…" />;
  const { result } = item;
  const percent = result ? savingsPercent(item.file.size, result.blob.size) : 0;
  return (
    <div className="flex flex-col gap-3">
      <ComparePreview
        busy={!current}
        before={{
          title: 'Original',
          url: item.url,
          width: item.image.width,
          height: item.image.height,
          bytes: item.file.size,
        }}
        after={
          result
            ? {
                title: 'Resultado',
                url: result.url,
                width: result.width,
                height: result.height,
                bytes: result.blob.size,
                extra: showSavings && (
                  <span
                    className={`block font-semibold ${percent >= 0 ? 'text-green' : 'text-amber'}`}
                  >
                    {percent >= 0
                      ? `${savingsLabel(percent)} (economia de ${formatBytes(item.file.size - result.blob.size)})`
                      : `${savingsLabel(percent)}: ficou maior que o original`}
                  </span>
                ),
              }
            : null
        }
      />
      {item.error && current && <ErrorNote>{item.error}</ErrorNote>}
      {result && current && !item.error && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => downloadBlob(result.blob, result.name)}
          >
            Baixar {result.name}
          </button>
        </div>
      )}
    </div>
  );
}

function ItemRow({
  item,
  current,
  selected,
  warning,
  onSelect,
  onRemove,
}: {
  item: Item;
  current: boolean;
  selected: boolean;
  warning: string | null;
  onSelect: () => void;
  onRemove: () => void;
}) {
  const { result, image } = item;
  const percent = result ? savingsPercent(item.file.size, result.blob.size) : 0;
  return (
    <li
      className={`flex flex-wrap items-center gap-3 rounded-xl border p-2 sm:flex-nowrap ${
        selected ? 'border-cyan/60 bg-surface-2' : 'border-line bg-bg'
      }`}
    >
      <button
        type="button"
        onClick={onSelect}
        aria-label={`Ver prévia de ${item.file.name}`}
        aria-pressed={selected}
        className="size-14 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-line p-0"
        style={checkerStyle}
      >
        <img
          src={result?.url ?? item.url}
          alt=""
          className="size-full object-contain"
        />
      </button>
      <div className="min-w-0 flex-1 text-sm">
        <p className="truncate font-medium text-text" title={item.file.name}>
          {item.file.name}
        </p>
        {item.loadError ? (
          <p className="text-danger">{item.loadError}</p>
        ) : !image ? (
          <Spinner label="Abrindo…" />
        ) : (
          <>
            <p className="text-muted">
              {dims(image.width, image.height)} · {formatBytes(item.file.size)}
            </p>
            {item.error && current ? (
              <p className="text-danger">{item.error}</p>
            ) : result ? (
              <p className={current ? 'text-text' : 'text-muted'}>
                → {dims(result.width, result.height)} ·{' '}
                {formatBytes(result.blob.size)}{' '}
                <span className={percent >= 0 ? 'text-green' : 'text-amber'}>
                  ({savingsLabel(percent)})
                </span>
              </p>
            ) : null}
            {!current && <Spinner />}
          </>
        )}
        {warning && <p className="text-amber">{warning}</p>}
      </div>
      <div className="flex shrink-0 gap-2">
        <button
          type="button"
          className="btn btn-ghost !min-h-9 !px-3 text-sm"
          disabled={!result || !current || Boolean(item.error)}
          onClick={() => result && downloadBlob(result.blob, result.name)}
          aria-label={`Baixar resultado de ${item.file.name}`}
        >
          Baixar
        </button>
        <button
          type="button"
          className="btn btn-ghost !min-h-9 !px-3 text-sm"
          onClick={onRemove}
          aria-label={`Remover ${item.file.name}`}
        >
          Remover
        </button>
      </div>
    </li>
  );
}
