import { useEffect, useId, useMemo, useState } from 'react';
import {
  CopyButton,
  Field,
  FileDrop,
  Panel,
  Stat,
  StatGrid,
} from '../../../components/ui';
import { downloadText } from '../../../lib/download';
import { formatBytes, formatCurrency, formatNumber } from '../../../lib/format';
import {
  closePdf,
  openPdf,
  passwordProblem,
  pdfErrorMessage,
} from '../_shared/doc-pdfjs';
import {
  buildLines,
  guessYear,
  type Line,
  type ParseOptions,
  parseAmountInput,
  parseTransactions,
  type TextPiece,
  type Transaction,
  transactionsToCsv,
} from './lib';

interface Row {
  id: string;
  date: string;
  description: string;
  amount: string;
  balance: string;
  page: number;
}

const money = (value: number | null) =>
  value === null
    ? ''
    : value.toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

const toRow = (tx: Transaction): Row => ({
  id: tx.id,
  date: tx.date,
  description: tx.description,
  amount: money(tx.amount),
  balance: money(tx.balance),
  page: tx.page,
});

const DATE_OK = /^\d{2}\/\d{2}\/\d{4}$/;

async function extractPieces(
  bytes: ArrayBuffer,
  password: string | undefined,
  onPage: (page: number, total: number) => void,
): Promise<{ pieces: TextPiece[]; pages: number }> {
  const doc = await openPdf(bytes, password);
  const pieces: TextPiece[] = [];
  try {
    for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber += 1) {
      onPage(pageNumber, doc.numPages);
      const page = await doc.getPage(pageNumber);
      const content = await page.getTextContent();
      for (const item of content.items) {
        if (!('str' in item)) continue;
        const [a, b, c, d, x, y] = item.transform as number[];
        const size = Math.hypot(c, d) || Math.hypot(a, b) || item.height || 10;
        pieces.push({
          page: pageNumber,
          x,
          y,
          width: item.width,
          height: size,
          str: item.str,
        });
      }
      page.cleanup();
    }
    return { pieces, pages: doc.numPages };
  } finally {
    await closePdf(doc);
  }
}

export default function ExtratoPdfParaCsv() {
  const id = useId();
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<ArrayBuffer | null>(null);
  const [password, setPassword] = useState('');
  const [needPassword, setNeedPassword] = useState<'pedir' | 'errada' | null>(
    null,
  );
  const [lines, setLines] = useState<Line[] | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');
  const [options, setOptions] = useState<ParseOptions>({
    year: new Date().getFullYear(),
    inheritDate: true,
    skipBalanceLines: true,
    lastIsBalance: true,
  });
  const [yearText, setYearText] = useState(String(new Date().getFullYear()));
  const [rows, setRows] = useState<Row[]>([]);
  const [includeBalance, setIncludeBalance] = useState(true);

  const read = async (data: ArrayBuffer, pass?: string) => {
    setError('');
    setLines(null);
    setRows([]);
    try {
      const { pieces, pages } = await extractPieces(data, pass, (page, total) =>
        setProgress(`Lendo página ${page} de ${total}…`),
      );
      setNeedPassword(null);
      const built = buildLines(pieces);
      const year = guessYear(built, new Date().getFullYear());
      setPageCount(pages);
      setYearText(String(year));
      setOptions((prev) => ({ ...prev, year }));
      setLines(built);
    } catch (err) {
      const problem = passwordProblem(err);
      if (problem) setNeedPassword(problem);
      else setError(pdfErrorMessage(err));
    } finally {
      setProgress('');
    }
  };

  const open = async (files: File[]) => {
    const next = files[0];
    if (!next) return;
    setFile(next);
    setPassword('');
    setNeedPassword(null);
    const data = await next.arrayBuffer();
    setBytes(data);
    await read(data);
  };

  useEffect(() => {
    if (!lines) return;
    setRows(parseTransactions(lines, options).map(toRow));
  }, [lines, options]);

  const parsedRows = useMemo(
    () =>
      rows.map((row) => ({
        row,
        amount: parseAmountInput(row.amount),
        balance:
          row.balance.trim() === '' ? null : parseAmountInput(row.balance),
      })),
    [rows],
  );

  const totals = useMemo(() => {
    let credits = 0;
    let debits = 0;
    for (const { amount } of parsedRows) {
      if (!Number.isFinite(amount)) continue;
      if (amount >= 0) credits += amount;
      else debits += amount;
    }
    return { credits, debits, net: credits + debits };
  }, [parsedRows]);

  const invalidCount = parsedRows.filter(
    ({ row, amount }) => !Number.isFinite(amount) || !DATE_OK.test(row.date),
  ).length;

  const csv = useMemo(
    () =>
      transactionsToCsv(
        parsedRows.map(({ row, amount, balance }) => ({
          id: row.id,
          date: row.date,
          description: row.description,
          amount,
          balance:
            balance !== null && Number.isFinite(balance) ? balance : null,
          page: row.page,
        })),
        includeBalance,
      ),
    [parsedRows, includeBalance],
  );

  const hasBalance = parsedRows.some(({ balance }) => balance !== null);
  const scanned = lines !== null && lines.length < Math.max(3, pageCount * 2);

  const update = (rowId: string, patch: Partial<Row>) =>
    setRows((list) =>
      list.map((row) => (row.id === rowId ? { ...row, ...patch } : row)),
    );

  const setOption = <K extends keyof ParseOptions>(
    key: K,
    value: ParseOptions[K],
  ) => setOptions((prev) => ({ ...prev, [key]: value }));

  const baseName = (file?.name ?? 'extrato').replace(/\.pdf$/i, '');

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Extrato em PDF">
          <FileDrop
            accept="application/pdf,.pdf"
            onFiles={open}
            label={
              file
                ? 'Abrir outro extrato'
                : 'Solte o extrato aqui ou clique para escolher'
            }
            hint="O PDF é lido no seu navegador. Nenhum dado bancário é enviado."
          />
          {file && (
            <p className="mt-3 text-sm text-muted">
              <span className="font-medium text-text">{file.name}</span> ·{' '}
              {formatBytes(file.size)}
              {pageCount > 0 &&
                ` · ${pageCount} ${pageCount === 1 ? 'página' : 'páginas'}`}
            </p>
          )}
          {needPassword && bytes && (
            <form
              className="mt-4 flex flex-wrap items-end gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                read(bytes, password);
              }}
            >
              <Field
                label="Senha do PDF"
                htmlFor={`${id}-pass`}
                hint={
                  needPassword === 'errada'
                    ? 'Senha incorreta. Tente de novo.'
                    : 'Muitos bancos protegem o extrato com parte do CPF. A senha fica só no seu navegador.'
                }
                className="flex-1"
              >
                <input
                  id={`${id}-pass`}
                  className="input"
                  type="password"
                  autoComplete="off"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={needPassword === 'errada'}
                />
              </Field>
              <button type="submit" className="btn btn-primary">
                Abrir
              </button>
            </form>
          )}
          <p className="mt-3 text-sm text-muted" aria-live="polite">
            {progress}
          </p>
          {error && (
            <p role="alert" className="mt-2 text-sm text-danger">
              {error}
            </p>
          )}
          <p className="mt-3 text-xs text-muted">
            Funciona com extratos gerados pelo banco (PDF com texto). Não há
            reconhecimento de texto (OCR): extratos escaneados ou fotografados
            não podem ser lidos.
          </p>
        </Panel>

        <Panel title="Leitura das linhas">
          <div className="grid gap-3">
            <Field
              label="Ano das datas sem ano"
              htmlFor={`${id}-year`}
              hint="Detectado no próprio extrato quando possível."
            >
              <input
                id={`${id}-year`}
                className="input"
                inputMode="numeric"
                value={yearText}
                onChange={(e) => {
                  setYearText(e.target.value);
                  const year = Number(e.target.value);
                  if (year >= 1900 && year <= 2100) setOption('year', year);
                }}
              />
            </Field>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-1"
                checked={options.inheritDate}
                onChange={(e) => setOption('inheritDate', e.target.checked)}
              />
              <span>
                Repetir a data anterior em linhas sem data
                <span className="block text-xs text-muted">
                  Para extratos que mostram a data só na primeira transação do
                  dia.
                </span>
              </span>
            </label>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-1"
                checked={options.lastIsBalance}
                onChange={(e) => setOption('lastIsBalance', e.target.checked)}
              />
              <span>
                Com dois valores na linha, o último é o saldo
                <span className="block text-xs text-muted">
                  Desmarque se o extrato não tem coluna de saldo.
                </span>
              </span>
            </label>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-1"
                checked={options.skipBalanceLines}
                onChange={(e) =>
                  setOption('skipBalanceLines', e.target.checked)
                }
              />
              <span>Ignorar linhas de saldo e totais</span>
            </label>
            <p className="text-xs text-amber">
              Mudar estas opções relê o extrato e desfaz as edições na tabela.
            </p>
          </div>
        </Panel>
      </div>

      {scanned && (
        <p
          role="alert"
          className="rounded-xl border border-amber/40 bg-amber/10 p-3 text-sm text-amber"
        >
          Quase nenhum texto foi encontrado neste PDF. Ele provavelmente é uma
          imagem escaneada, e esta ferramenta não faz OCR. Baixe o extrato de
          novo pelo app ou site do banco, em PDF.
        </p>
      )}

      {lines && !scanned && (
        <Panel
          title="Transações"
          actions={
            <>
              <CopyButton value={csv} label="Copiar CSV" />
              <button
                type="button"
                className="btn btn-primary !min-h-9 !px-3 text-sm"
                disabled={rows.length === 0}
                onClick={() =>
                  downloadText(`﻿${csv}`, `${baseName}.csv`, 'text/csv')
                }
              >
                Baixar CSV
              </button>
            </>
          }
        >
          <StatGrid>
            <Stat label="Transações" value={formatNumber(rows.length)} />
            <Stat label="Entradas" value={formatCurrency(totals.credits)} />
            <Stat label="Saídas" value={formatCurrency(totals.debits)} />
            <Stat
              label="Resultado"
              value={formatCurrency(totals.net)}
              highlight
            />
          </StatGrid>
          <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
            {hasBalance && (
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={includeBalance}
                  onChange={(e) => setIncludeBalance(e.target.checked)}
                />
                Incluir coluna de saldo no CSV
              </label>
            )}
            {invalidCount > 0 && (
              <span className="text-danger" aria-live="polite">
                {invalidCount} {invalidCount === 1 ? 'linha tem' : 'linhas têm'}{' '}
                data ou valor inválido (destacado em vermelho).
              </span>
            )}
          </div>

          {rows.length === 0 ? (
            <p className="mt-4 text-sm text-muted">
              Nenhuma transação reconhecida. Confira as opções acima ou veja o
              texto lido do PDF abaixo.
            </p>
          ) : (
            <div className="mt-4 max-h-[70vh] overflow-auto rounded-xl border border-line">
              <table className="w-full border-collapse text-sm">
                <thead className="sticky top-0 z-10 bg-surface-2 text-left">
                  <tr>
                    <th scope="col" className="px-2 py-2">
                      Data
                    </th>
                    <th scope="col" className="px-2 py-2">
                      Descrição
                    </th>
                    <th scope="col" className="px-2 py-2 text-right">
                      Valor (R$)
                    </th>
                    {hasBalance && (
                      <th scope="col" className="px-2 py-2 text-right">
                        Saldo (R$)
                      </th>
                    )}
                    <th scope="col" className="px-2 py-2">
                      <span className="sr-only">Ações</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {parsedRows.map(({ row, amount, balance }, index) => {
                    const dateBad = !DATE_OK.test(row.date);
                    const amountBad = !Number.isFinite(amount);
                    const balanceBad =
                      balance !== null && !Number.isFinite(balance);
                    return (
                      <tr key={row.id} className="border-t border-line">
                        <td className="px-1 py-1">
                          <input
                            className={`input !min-h-8 w-28 !px-2 !py-1 font-mono text-sm ${dateBad ? '!border-danger' : ''}`}
                            value={row.date}
                            aria-label={`Data da linha ${index + 1}`}
                            aria-invalid={dateBad}
                            onChange={(e) =>
                              update(row.id, { date: e.target.value })
                            }
                          />
                        </td>
                        <td className="px-1 py-1">
                          <input
                            className="input !min-h-8 w-full min-w-48 !px-2 !py-1 text-sm"
                            value={row.description}
                            aria-label={`Descrição da linha ${index + 1}`}
                            onChange={(e) =>
                              update(row.id, { description: e.target.value })
                            }
                          />
                        </td>
                        <td className="px-1 py-1">
                          <input
                            className={`input !min-h-8 w-32 !px-2 !py-1 text-right font-mono text-sm ${amountBad ? '!border-danger' : amount < 0 ? 'text-danger' : 'text-green'}`}
                            value={row.amount}
                            inputMode="decimal"
                            aria-label={`Valor da linha ${index + 1}`}
                            aria-invalid={amountBad}
                            onChange={(e) =>
                              update(row.id, { amount: e.target.value })
                            }
                            onBlur={() => {
                              if (!amountBad)
                                update(row.id, { amount: money(amount) });
                            }}
                          />
                        </td>
                        {hasBalance && (
                          <td className="px-1 py-1">
                            <input
                              className={`input !min-h-8 w-32 !px-2 !py-1 text-right font-mono text-sm ${balanceBad ? '!border-danger' : ''}`}
                              value={row.balance}
                              inputMode="decimal"
                              aria-label={`Saldo da linha ${index + 1}`}
                              aria-invalid={balanceBad}
                              onChange={(e) =>
                                update(row.id, { balance: e.target.value })
                              }
                            />
                          </td>
                        )}
                        <td className="px-1 py-1 text-right">
                          <button
                            type="button"
                            className="btn btn-ghost !min-h-8 !px-2 text-sm"
                            aria-label={`Remover linha ${index + 1}`}
                            onClick={() =>
                              setRows((list) =>
                                list.filter((r) => r.id !== row.id),
                              )
                            }
                          >
                            ✕
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-ghost !min-h-9 !px-3 text-sm"
              onClick={() =>
                setRows((list) => [
                  ...list,
                  {
                    id: `n${Date.now()}`,
                    date: list[list.length - 1]?.date ?? '',
                    description: '',
                    amount: '0,00',
                    balance: '',
                    page: 0,
                  },
                ])
              }
            >
              Adicionar linha
            </button>
          </div>
          <p className="mt-3 text-xs text-muted">
            Confira sempre o resultado: cada banco monta o extrato de um jeito.
            Valores com "-", "D" ou entre parênteses viram negativos. O CSV usa
            ponto e vírgula e vírgula decimal, que o Excel em português abre
            direto.
          </p>
        </Panel>
      )}

      {lines && lines.length > 0 && (
        <details className="rounded-2xl border border-line bg-surface p-4">
          <summary className="cursor-pointer text-sm font-medium">
            Ver o texto lido do PDF ({formatNumber(lines.length)} linhas)
          </summary>
          <pre className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap font-mono text-xs text-muted">
            {lines
              .slice(0, 2000)
              .map(
                (line) =>
                  `[p${line.page}] ${line.cells.map((c) => c.text).join(' | ')}`,
              )
              .join('\n')}
          </pre>
        </details>
      )}
    </div>
  );
}
