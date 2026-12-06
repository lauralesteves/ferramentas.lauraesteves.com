import {
  useDeferredValue,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Field, FileDrop, Panel, Stat, StatGrid } from '../../../components/ui';
import { downloadText } from '../../../lib/download';
import { formatBytes, formatNumber } from '../../../lib/format';
import {
  type Delimiter,
  filterRows,
  normalizeSearch,
  sortIndices,
  type Table,
  toCsv,
} from './lib';
import type { ParseRequest, ParseResponse } from './worker';

type Settings = Omit<ParseRequest, 'bytes'>;

const DELIMITER_NAMES: Record<Delimiter, string> = {
  ',': 'Vírgula (,)',
  ';': 'Ponto e vírgula (;)',
  '\t': 'Tabulação',
  '|': 'Barra vertical (|)',
};

const TYPE_NAMES = { numero: 'número', data: 'data', texto: 'texto' } as const;

interface Parsed {
  table: Table;
  encoding: 'utf-8' | 'windows-1252';
  delimiter: Delimiter;
  hasHeader: boolean;
  decimalComma: boolean;
}

export default function VisualizadorDeCsv() {
  const id = useId();
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<ArrayBuffer | null>(null);
  const [settings, setSettings] = useState<Settings>({
    encoding: 'auto',
    delimiter: 'auto',
    header: 'auto',
    decimal: 'auto',
  });
  const [parsed, setParsed] = useState<Parsed | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [searchColumn, setSearchColumn] = useState<number | null>(null);
  const [sort, setSort] = useState<{
    column: number;
    dir: 'asc' | 'desc';
  } | null>(null);
  const [pageSize, setPageSize] = useState(100);
  const [page, setPage] = useState(0);
  const workerRef = useRef<Worker | null>(null);
  const deferredQuery = useDeferredValue(query);

  useEffect(() => () => workerRef.current?.terminate(), []);

  useEffect(() => {
    if (!bytes) return;
    setLoading(true);
    setError('');
    workerRef.current?.terminate();
    const worker = new Worker(new URL('./worker.ts', import.meta.url), {
      type: 'module',
    });
    workerRef.current = worker;
    worker.onmessage = (event: MessageEvent<ParseResponse>) => {
      const data = event.data;
      if (data.type === 'done') {
        setParsed({
          table: data.table,
          encoding: data.encoding,
          delimiter: data.delimiter,
          hasHeader: data.hasHeader,
          decimalComma: data.decimalComma,
        });
      } else {
        setError(`Não foi possível ler o arquivo: ${data.message}`);
      }
      setLoading(false);
      worker.terminate();
      workerRef.current = null;
    };
    worker.onerror = () => {
      setError(
        'Não foi possível ler o arquivo. Ele pode ser grande demais para o navegador.',
      );
      setLoading(false);
    };
    const copy = bytes.slice(0);
    worker.postMessage({ ...settings, bytes: copy } satisfies ParseRequest, [
      copy,
    ]);
  }, [bytes, settings]);

  const open = async (files: File[]) => {
    const next = files[0];
    if (!next) return;
    setFile(next);
    setParsed(null);
    setQuery('');
    setSearchColumn(null);
    setSort(null);
    setPage(0);
    setSettings({
      encoding: 'auto',
      delimiter: 'auto',
      header: 'auto',
      decimal: 'auto',
    });
    setBytes(await next.arrayBuffer());
  };

  const table = parsed?.table ?? null;

  // Texto normalizado de cada linha, calculado uma vez, para a busca ficar rápida.
  const haystack = useMemo(
    () => table?.rows.map((row) => normalizeSearch(row.join('\u0001'))) ?? [],
    [table],
  );

  const visible = useMemo(() => {
    if (!table || !parsed) return [];
    let indices: number[];
    const q = normalizeSearch(deferredQuery.trim());
    if (q === '') {
      indices = table.rows.map((_, i) => i);
    } else if (searchColumn === null) {
      indices = [];
      for (let i = 0; i < haystack.length; i += 1) {
        if (haystack[i].includes(q)) indices.push(i);
      }
    } else {
      indices = filterRows(table.rows, deferredQuery, searchColumn);
    }
    if (sort) {
      indices = sortIndices(
        indices,
        table.rows,
        sort.column,
        table.types[sort.column],
        sort.dir,
        parsed.decimalComma,
      );
    }
    return indices;
  }, [table, parsed, haystack, deferredQuery, searchColumn, sort]);

  const pages = Math.max(1, Math.ceil(visible.length / pageSize));
  const current = Math.min(page, pages - 1);
  const slice = visible.slice(current * pageSize, (current + 1) * pageSize);

  const toggleSort = (column: number) => {
    setPage(0);
    setSort((prev) =>
      prev?.column !== column
        ? { column, dir: 'asc' }
        : prev.dir === 'asc'
          ? { column, dir: 'desc' }
          : null,
    );
  };

  const exportCsv = () => {
    if (!table || !parsed) return;
    const rows = [table.headers, ...visible.map((i) => table.rows[i])];
    const base = (file?.name ?? 'tabela').replace(/\.(csv|tsv|txt)$/i, '');
    downloadText(`﻿${toCsv(rows, ';')}`, `${base}-filtrado.csv`, 'text/csv');
  };

  const setSetting = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    setPage(0);
    setSort(null);
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <Panel title="Arquivo">
          <FileDrop
            accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain"
            onFiles={open}
            label={
              file
                ? 'Abrir outro CSV'
                : 'Solte o CSV aqui ou clique para escolher'
            }
            hint="Aceita .csv, .tsv e .txt. O arquivo é lido no seu navegador e não é enviado."
          />
          {file && (
            <p className="mt-3 text-sm text-muted">
              <span className="font-medium text-text">{file.name}</span> ·{' '}
              {formatBytes(file.size)}
            </p>
          )}
          {error && (
            <p role="alert" className="mt-3 text-sm text-danger">
              {error}
            </p>
          )}
        </Panel>

        <Panel title="Leitura">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Delimitador" htmlFor={`${id}-delim`}>
              <select
                id={`${id}-delim`}
                className="input"
                value={settings.delimiter}
                onChange={(e) =>
                  setSetting(
                    'delimiter',
                    e.target.value as Settings['delimiter'],
                  )
                }
              >
                <option value="auto">
                  Automático
                  {parsed && settings.delimiter === 'auto'
                    ? ` (${DELIMITER_NAMES[parsed.delimiter]})`
                    : ''}
                </option>
                {(Object.keys(DELIMITER_NAMES) as Delimiter[]).map((d) => (
                  <option key={d} value={d}>
                    {DELIMITER_NAMES[d]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Primeira linha" htmlFor={`${id}-header`}>
              <select
                id={`${id}-header`}
                className="input"
                value={settings.header}
                onChange={(e) =>
                  setSetting('header', e.target.value as Settings['header'])
                }
              >
                <option value="auto">
                  Automático
                  {parsed && settings.header === 'auto'
                    ? parsed.hasHeader
                      ? ' (é cabeçalho)'
                      : ' (são dados)'
                    : ''}
                </option>
                <option value="sim">É cabeçalho</option>
                <option value="nao">São dados</option>
              </select>
            </Field>
            <Field label="Codificação" htmlFor={`${id}-enc`}>
              <select
                id={`${id}-enc`}
                className="input"
                value={settings.encoding}
                onChange={(e) =>
                  setSetting('encoding', e.target.value as Settings['encoding'])
                }
              >
                <option value="auto">
                  Automática
                  {parsed && settings.encoding === 'auto'
                    ? ` (${parsed.encoding === 'utf-8' ? 'UTF-8' : 'Windows-1252'})`
                    : ''}
                </option>
                <option value="utf-8">UTF-8</option>
                <option value="windows-1252">
                  Windows-1252 (Excel antigo)
                </option>
              </select>
            </Field>
            <Field label="Números" htmlFor={`${id}-dec`}>
              <select
                id={`${id}-dec`}
                className="input"
                value={settings.decimal}
                onChange={(e) =>
                  setSetting('decimal', e.target.value as Settings['decimal'])
                }
              >
                <option value="auto">
                  Automático
                  {parsed && settings.decimal === 'auto'
                    ? parsed.decimalComma
                      ? ' (1.234,56)'
                      : ' (1,234.56)'
                    : ''}
                </option>
                <option value="virgula">1.234,56 (vírgula decimal)</option>
                <option value="ponto">1,234.56 (ponto decimal)</option>
              </select>
            </Field>
          </div>
        </Panel>
      </div>

      {loading && (
        <p className="text-sm text-muted" aria-live="polite">
          Lendo o arquivo…
        </p>
      )}

      {table && parsed && (
        <Panel
          title="Tabela"
          actions={
            <button
              type="button"
              className="btn btn-ghost !min-h-9 !px-3 text-sm"
              onClick={exportCsv}
              disabled={visible.length === 0}
            >
              Baixar resultado (CSV)
            </button>
          }
        >
          <StatGrid>
            <Stat
              label="Linhas"
              value={formatNumber(table.rows.length)}
              highlight
            />
            <Stat label="Colunas" value={formatNumber(table.headers.length)} />
            <Stat label="Encontradas" value={formatNumber(visible.length)} />
            <Stat
              label="Delimitador"
              value={DELIMITER_NAMES[parsed.delimiter]}
            />
          </StatGrid>

          <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto]">
            <Field label="Buscar" htmlFor={`${id}-q`}>
              <input
                id={`${id}-q`}
                className="input"
                type="search"
                value={query}
                placeholder="Digite para filtrar as linhas"
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(0);
                }}
              />
            </Field>
            <Field label="Buscar em" htmlFor={`${id}-qcol`}>
              <select
                id={`${id}-qcol`}
                className="input"
                value={searchColumn ?? ''}
                onChange={(e) => {
                  setSearchColumn(
                    e.target.value === '' ? null : Number(e.target.value),
                  );
                  setPage(0);
                }}
              >
                <option value="">Todas as colunas</option>
                {table.headers.map((h, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: colunas são fixas e podem ter nomes repetidos
                  <option key={i} value={i}>
                    {h}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Por página" htmlFor={`${id}-size`}>
              <select
                id={`${id}-size`}
                className="input"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(0);
                }}
              >
                {[50, 100, 250, 500].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <p className="sr-only" aria-live="polite">
            {formatNumber(visible.length)} linhas encontradas.
          </p>

          <div className="mt-4 max-h-[70vh] overflow-auto rounded-xl border border-line">
            <table className="w-full border-collapse text-sm">
              <thead className="sticky top-0 z-10 bg-surface-2">
                <tr>
                  <th
                    scope="col"
                    className="px-2 py-2 text-right font-mono text-xs text-muted"
                  >
                    #
                  </th>
                  {table.headers.map((header, col) => {
                    const active = sort?.column === col;
                    return (
                      <th
                        // biome-ignore lint/suspicious/noArrayIndexKey: colunas são fixas e podem ter nomes repetidos
                        key={col}
                        scope="col"
                        aria-sort={
                          active
                            ? sort.dir === 'asc'
                              ? 'ascending'
                              : 'descending'
                            : 'none'
                        }
                        className="whitespace-nowrap px-2 py-1 text-left"
                      >
                        <button
                          type="button"
                          onClick={() => toggleSort(col)}
                          className={`flex items-center gap-1 rounded px-1 py-1 font-semibold hover:text-cyan ${active ? 'text-cyan' : 'text-text'}`}
                          title={`Ordenar por ${header} (${TYPE_NAMES[table.types[col]]})`}
                        >
                          {header}
                          <span
                            aria-hidden="true"
                            className="text-xs text-muted"
                          >
                            {active ? (sort.dir === 'asc' ? '▲' : '▼') : '↕'}
                          </span>
                        </button>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {slice.map((rowIndex) => {
                  const row = table.rows[rowIndex];
                  return (
                    <tr
                      key={rowIndex}
                      className="border-t border-line odd:bg-bg"
                    >
                      <td className="px-2 py-1.5 text-right font-mono text-xs text-muted">
                        {rowIndex + 1}
                      </td>
                      {row.map((cell, col) => (
                        <td
                          // biome-ignore lint/suspicious/noArrayIndexKey: colunas são fixas
                          key={col}
                          title={cell.length > 60 ? cell : undefined}
                          className={`max-w-[24rem] truncate px-2 py-1.5 ${
                            table.types[col] === 'texto'
                              ? 'text-left'
                              : 'text-right font-mono tabular-nums'
                          }`}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {visible.length === 0 && (
              <p className="p-4 text-center text-sm text-muted">
                Nenhuma linha encontrada.
              </p>
            )}
          </div>

          <nav
            aria-label="Paginação"
            className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm"
          >
            <span className="text-muted">
              {visible.length === 0
                ? '0 linhas'
                : `Linhas ${formatNumber(current * pageSize + 1)}–${formatNumber(
                    Math.min(visible.length, (current + 1) * pageSize),
                  )} de ${formatNumber(visible.length)}`}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                className="btn btn-ghost !min-h-9 !px-3"
                disabled={current === 0}
                onClick={() => setPage(0)}
                aria-label="Primeira página"
              >
                «
              </button>
              <button
                type="button"
                className="btn btn-ghost !min-h-9 !px-3"
                disabled={current === 0}
                onClick={() => setPage(current - 1)}
                aria-label="Página anterior"
              >
                ‹
              </button>
              <span className="px-2 text-muted">
                {formatNumber(current + 1)} / {formatNumber(pages)}
              </span>
              <button
                type="button"
                className="btn btn-ghost !min-h-9 !px-3"
                disabled={current >= pages - 1}
                onClick={() => setPage(current + 1)}
                aria-label="Próxima página"
              >
                ›
              </button>
              <button
                type="button"
                className="btn btn-ghost !min-h-9 !px-3"
                disabled={current >= pages - 1}
                onClick={() => setPage(pages - 1)}
                aria-label="Última página"
              >
                »
              </button>
            </div>
          </nav>
          <p className="mt-3 text-xs text-muted">
            Clique no nome de uma coluna para ordenar (crescente, decrescente e
            sem ordem). Colunas de números e datas no formato brasileiro são
            ordenadas pelo valor. O CSV baixado usa ponto e vírgula, que o Excel
            em português abre direto.
          </p>
        </Panel>
      )}
    </div>
  );
}
