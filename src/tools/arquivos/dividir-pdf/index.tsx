import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Field,
  FileDrop,
  Panel,
  Segmented,
  Stat,
  StatGrid,
} from '../../../components/ui';
import { downloadBlob } from '../../../lib/download';
import { formatBytes, formatNumber } from '../../../lib/format';
import { describePages } from '../_shared/doc-page-ranges';
import {
  closePdf,
  openPdf,
  pdfErrorMessage,
  renderPageThumbnail,
} from '../_shared/doc-pdfjs';
import { buildGroups, type SplitMode } from './lib';
import type { SplitRequest, SplitResponse } from './worker';

const MAX_THUMBS = 60;

const MODES: { value: SplitMode; label: string }[] = [
  { value: 'intervalos', label: 'Intervalos' },
  { value: 'extrair', label: 'Extrair páginas' },
  { value: 'cada-pagina', label: 'Uma por arquivo' },
  { value: 'a-cada-n', label: 'A cada N páginas' },
];

interface Part {
  name: string;
  bytes: Uint8Array;
  pages: number;
}

const pdfBlob = (bytes: Uint8Array) =>
  new Blob([bytes as BlobPart], { type: 'application/pdf' });

export default function DividirPdf() {
  const id = useId();
  const [file, setFile] = useState<File | null>(null);
  const [total, setTotal] = useState(0);
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [mode, setMode] = useState<SplitMode>('intervalos');
  const [ranges, setRanges] = useState('');
  const [every, setEvery] = useState('2');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const [parts, setParts] = useState<Part[]>([]);
  const [zip, setZip] = useState<Uint8Array | null>(null);
  const loadToken = useRef(0);
  const workerRef = useRef<Worker | null>(null);

  useEffect(() => () => workerRef.current?.terminate(), []);

  const open = async (files: File[]) => {
    const next = files[0];
    if (!next) return;
    const token = ++loadToken.current;
    setFile(next);
    setTotal(0);
    setThumbs([]);
    setParts([]);
    setZip(null);
    setError('');
    try {
      const doc = await openPdf(await next.arrayBuffer());
      if (token !== loadToken.current) return;
      setTotal(doc.numPages);
      setRanges(doc.numPages > 1 ? `1-${Math.ceil(doc.numPages / 2)}` : '1');
      const limit = Math.min(doc.numPages, MAX_THUMBS);
      for (let page = 1; page <= limit; page += 1) {
        const thumb = await renderPageThumbnail(doc, page, 110);
        if (token !== loadToken.current) break;
        setThumbs((list) => [...list, thumb]);
      }
      await closePdf(doc);
    } catch (err) {
      if (token === loadToken.current) {
        setError(pdfErrorMessage(err));
        setFile(null);
      }
    }
  };

  const groups = useMemo(
    () =>
      total > 0
        ? buildGroups(mode, total, { ranges, every: Number(every) })
        : null,
    [mode, total, ranges, every],
  );

  const pageGroup = useMemo(() => {
    const map = new Map<number, number>();
    if (groups?.ok) {
      groups.groups.forEach((group, index) => {
        for (const page of group) if (!map.has(page)) map.set(page, index);
      });
    }
    return map;
  }, [groups]);

  const split = async () => {
    if (!file || !groups?.ok) return;
    setBusy(true);
    setError('');
    setParts([]);
    setZip(null);
    setProgress('Lendo o arquivo…');
    try {
      const bytes = await file.arrayBuffer();
      workerRef.current?.terminate();
      const worker = new Worker(new URL('./worker.ts', import.meta.url), {
        type: 'module',
      });
      workerRef.current = worker;
      const result = await new Promise<{
        parts: Part[];
        zip: Uint8Array | null;
      }>((resolve, reject) => {
        worker.onmessage = (event: MessageEvent<SplitResponse>) => {
          const data = event.data;
          if (data.type === 'progress') {
            setProgress(`Gerando arquivo ${data.done} de ${data.total}…`);
          } else if (data.type === 'done') {
            resolve({ parts: data.parts, zip: data.zip });
          } else {
            reject(
              new Error(
                data.encrypted
                  ? 'Este PDF está protegido por senha ou criptografado. Remova a proteção e tente de novo.'
                  : `Não foi possível dividir o PDF: ${data.message}`,
              ),
            );
          }
        };
        worker.onerror = () =>
          reject(new Error('O processamento falhou no navegador.'));
        worker.postMessage(
          {
            bytes,
            groups: groups.groups,
            baseName: file.name,
          } satisfies SplitRequest,
          [bytes],
        );
      });
      worker.terminate();
      workerRef.current = null;
      setParts(result.parts);
      setZip(result.zip);
      if (result.zip) {
        downloadBlob(
          new Blob([result.zip as BlobPart], { type: 'application/zip' }),
          `${file.name.replace(/\.pdf$/i, '')}-dividido.zip`,
        );
      } else if (result.parts[0]) {
        downloadBlob(pdfBlob(result.parts[0].bytes), result.parts[0].name);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
      setProgress('');
    }
  };

  const groupCount = groups?.ok ? groups.groups.length : 0;
  const colors = ['bg-cyan', 'bg-purple', 'bg-green', 'bg-amber'];

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
      <div className="grid content-start gap-4">
        <Panel title="Arquivo">
          <FileDrop
            accept="application/pdf,.pdf"
            onFiles={open}
            label={
              file ? 'Trocar o PDF' : 'Solte o PDF aqui ou clique para escolher'
            }
            hint="O arquivo é lido no seu navegador e não é enviado para lugar nenhum."
          />
          {file && (
            <p className="mt-3 text-sm text-muted">
              <span className="font-medium text-text">{file.name}</span> ·{' '}
              {formatBytes(file.size)}
              {total > 0 && ` · ${total} ${total === 1 ? 'página' : 'páginas'}`}
            </p>
          )}
        </Panel>

        <Panel title="Como dividir">
          <div className="grid gap-4">
            <Segmented
              label="Modo de divisão"
              value={mode}
              options={MODES}
              onChange={setMode}
            />
            {(mode === 'intervalos' || mode === 'extrair') && (
              <Field
                label="Páginas"
                htmlFor={`${id}-ranges`}
                hint={
                  mode === 'intervalos'
                    ? 'Cada intervalo vira um arquivo. Ex.: 1-3, 5, 8-10 (use "8-" para ir até o fim).'
                    : 'Todas as páginas escolhidas vão para um único PDF, na ordem digitada.'
                }
              >
                <input
                  id={`${id}-ranges`}
                  className="input"
                  value={ranges}
                  placeholder="1-3, 5, 8-10"
                  onChange={(e) => setRanges(e.target.value)}
                  aria-invalid={groups ? !groups.ok : undefined}
                />
              </Field>
            )}
            {mode === 'a-cada-n' && (
              <Field
                label="Páginas por arquivo"
                htmlFor={`${id}-every`}
                hint="A última parte fica com as páginas que sobrarem."
              >
                <input
                  id={`${id}-every`}
                  className="input"
                  type="number"
                  min={1}
                  inputMode="numeric"
                  value={every}
                  onChange={(e) => setEvery(e.target.value)}
                />
              </Field>
            )}
            {mode === 'cada-pagina' && (
              <p className="text-sm text-muted">
                Cada página vira um PDF separado. Tudo vem junto em um .zip.
              </p>
            )}
            {groups && !groups.ok && (
              <p role="alert" className="text-sm text-danger">
                {groups.error}
              </p>
            )}
            <StatGrid>
              <Stat
                label="Arquivos"
                value={formatNumber(groupCount)}
                highlight
              />
              <Stat
                label="Páginas usadas"
                value={formatNumber(pageGroup.size)}
              />
            </StatGrid>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                className="btn btn-primary"
                disabled={!file || !groups?.ok || busy}
                onClick={split}
              >
                {busy
                  ? 'Dividindo…'
                  : groupCount > 1
                    ? 'Dividir e baixar .zip'
                    : 'Gerar e baixar PDF'}
              </button>
              <span className="text-sm text-muted" aria-live="polite">
                {progress}
              </span>
            </div>
            {error && (
              <p role="alert" className="text-sm text-danger">
                {error}
              </p>
            )}
          </div>
        </Panel>

        {parts.length > 0 && (
          <Panel
            title="Arquivos gerados"
            actions={
              zip && (
                <button
                  type="button"
                  className="btn btn-ghost !min-h-9 !px-3 text-sm"
                  onClick={() =>
                    downloadBlob(
                      new Blob([zip as BlobPart], { type: 'application/zip' }),
                      `${(file?.name ?? 'documento').replace(/\.pdf$/i, '')}-dividido.zip`,
                    )
                  }
                >
                  Baixar .zip de novo
                </button>
              )
            }
          >
            <ul className="grid max-h-80 gap-1 overflow-auto">
              {parts.map((part) => (
                <li
                  key={part.name}
                  className="flex items-center justify-between gap-2 rounded-lg bg-bg px-3 py-2 text-sm"
                >
                  <span className="min-w-0 truncate" title={part.name}>
                    {part.name}
                  </span>
                  <span className="flex shrink-0 items-center gap-2 text-muted">
                    {part.pages} pág. · {formatBytes(part.bytes.byteLength)}
                    <button
                      type="button"
                      className="link"
                      onClick={() =>
                        downloadBlob(pdfBlob(part.bytes), part.name)
                      }
                      aria-label={`Baixar ${part.name}`}
                    >
                      Baixar
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>

      <Panel title="Páginas">
        {total === 0 ? (
          <p className="text-sm text-muted">
            As miniaturas aparecem aqui depois que você escolher um PDF.
          </p>
        ) : (
          <>
            <p className="mb-3 text-sm text-muted">
              A cor indica em qual arquivo cada página vai parar. Páginas
              apagadas ficam de fora.
            </p>
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 xl:grid-cols-5">
              {Array.from({ length: Math.min(total, MAX_THUMBS) }, (_, i) => {
                const page = i + 1;
                const group = pageGroup.get(page);
                const included = group !== undefined;
                return (
                  <li
                    key={page}
                    className={`relative flex flex-col items-center gap-1 rounded-lg border p-1 ${
                      included
                        ? 'border-line bg-bg'
                        : 'border-transparent opacity-35'
                    }`}
                  >
                    <div className="flex aspect-[3/4] w-full items-center justify-center overflow-hidden rounded bg-surface-2">
                      {thumbs[i] ? (
                        <img
                          src={thumbs[i]}
                          alt={`Página ${page}`}
                          className="max-h-full max-w-full"
                        />
                      ) : (
                        <span className="text-xs text-muted">…</span>
                      )}
                    </div>
                    <span className="flex items-center gap-1 text-xs text-muted">
                      {included && (
                        <span
                          aria-hidden="true"
                          className={`inline-block h-2 w-2 rounded-full ${colors[group % colors.length]}`}
                        />
                      )}
                      {page}
                      {included && (
                        <span className="sr-only">
                          , no arquivo {group + 1}
                        </span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
            {total > MAX_THUMBS && (
              <p className="mt-3 text-xs text-muted">
                Mostrando as primeiras {MAX_THUMBS} de {total} páginas. A
                divisão usa o documento inteiro.
              </p>
            )}
            {groups?.ok && groups.groups.length <= 12 && (
              <ol className="mt-4 grid gap-1 text-sm">
                {groups.groups.map((group, index) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: lista derivada, a posição é a identidade do arquivo
                  <li key={`${index}-${group[0]}`} className="text-muted">
                    Arquivo {index + 1}:{' '}
                    <span className="text-text">
                      páginas {describePages(group)}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </>
        )}
      </Panel>
    </div>
  );
}
