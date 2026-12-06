import { useId, useState } from 'react';
import { CopyButton, Field, Panel } from '../../../components/ui';
import { downloadText } from '../../../lib/download';
import { type Align, importTable, normalize, toMarkdownTable } from './lib';

const MAX_ROWS = 100;
const MAX_COLS = 20;

const INITIAL: string[][] = [
  ['Ingrediente', 'Quantidade', 'Preço'],
  ['Farinha', '500 g', 'R$ 6,90'],
  ['Leite', '250 mL', 'R$ 4,50'],
];

const ALIGN_LABEL: Record<Align, string> = {
  none: 'Padrão',
  left: 'Esquerda',
  center: 'Centro',
  right: 'Direita',
};

export default function GeradorDeTabelaMarkdown() {
  const id = useId();
  const [rows, setRows] = useState<string[][]>(INITIAL);
  const [aligns, setAligns] = useState<Align[]>(['left', 'left', 'right']);
  const [pretty, setPretty] = useState(true);
  const [paste, setPaste] = useState('');
  const [importError, setImportError] = useState('');

  const cols = rows[0]?.length ?? 0;
  const colKeys = Array.from({ length: cols }, (_, c) => `col-${c}`);
  const markdown = toMarkdownTable(rows, aligns, pretty);

  const setCell = (r: number, c: number, value: string) =>
    setRows((prev) =>
      prev.map((row, i) =>
        i === r ? row.map((cell, j) => (j === c ? value : cell)) : row,
      ),
    );
  const addRow = () =>
    rows.length < MAX_ROWS && setRows((p) => [...p, Array(cols).fill('')]);
  const removeRow = (r: number) =>
    rows.length > 2 && setRows((p) => p.filter((_, i) => i !== r));
  const addCol = () => {
    if (cols >= MAX_COLS) return;
    setRows((p) =>
      p.map((row, i) => [...row, i === 0 ? `Coluna ${cols + 1}` : '']),
    );
    setAligns((a) => [...a, 'none']);
  };
  const removeCol = (c: number) => {
    if (cols <= 1) return;
    setRows((p) => p.map((row) => row.filter((_, j) => j !== c)));
    setAligns((a) => a.filter((_, j) => j !== c));
  };

  const doImport = () => {
    const result = importTable(paste);
    if (!result) {
      setImportError(
        'Não consegui ler esse conteúdo. Cole CSV, TSV (do Excel ou Planilhas) ou uma tabela Markdown.',
      );
      return;
    }
    const sliced = normalize(
      result.rows.slice(0, MAX_ROWS).map((r) => r.slice(0, MAX_COLS)),
    );
    if (sliced.length === 1) sliced.push(Array(sliced[0].length).fill(''));
    setRows(sliced);
    setAligns(
      Array.from(
        { length: sliced[0].length },
        (_, i) => result.aligns[i] ?? 'none',
      ),
    );
    setImportError('');
    setPaste('');
  };

  return (
    <div className="flex flex-col gap-4">
      <Panel
        title="Tabela"
        actions={
          <>
            <button
              type="button"
              className="btn btn-ghost !min-h-9 !px-3 text-sm"
              onClick={addRow}
              disabled={rows.length >= MAX_ROWS}
            >
              + Linha
            </button>
            <button
              type="button"
              className="btn btn-ghost !min-h-9 !px-3 text-sm"
              onClick={addCol}
              disabled={cols >= MAX_COLS}
            >
              + Coluna
            </button>
            <button
              type="button"
              className="btn btn-ghost !min-h-9 !px-3 text-sm"
              onClick={() => {
                setRows([Array(cols).fill(''), Array(cols).fill('')]);
              }}
            >
              Limpar
            </button>
          </>
        }
      >
        <div className="overflow-x-auto">
          <table className="border-separate border-spacing-1">
            <caption className="sr-only">
              Editor da tabela. A primeira linha é o cabeçalho.
            </caption>
            <thead>
              <tr>
                {colKeys.map((colKey, c) => (
                  <th
                    key={colKey}
                    scope="col"
                    className="min-w-36 align-bottom font-normal"
                  >
                    <div className="flex items-center gap-1">
                      <label className="sr-only" htmlFor={`${id}-al-${c}`}>
                        Alinhamento da coluna {c + 1}
                      </label>
                      <select
                        id={`${id}-al-${c}`}
                        className="input !min-h-8 !py-1 text-xs"
                        value={aligns[c] ?? 'none'}
                        onChange={(e) =>
                          setAligns((a) => {
                            const next = [...a];
                            next[c] = e.target.value as Align;
                            return next;
                          })
                        }
                      >
                        {(Object.keys(ALIGN_LABEL) as Align[]).map((a) => (
                          <option key={a} value={a}>
                            {ALIGN_LABEL[a]}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="btn btn-ghost !min-h-8 !px-2 text-xs"
                        onClick={() => removeCol(c)}
                        disabled={cols <= 1}
                        aria-label={`Remover coluna ${c + 1}`}
                      >
                        ×
                      </button>
                    </div>
                  </th>
                ))}
                <th>
                  <span className="sr-only">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, r) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: linhas são posicionais
                <tr key={r}>
                  {row.map((cell, c) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: células são posicionais
                    <td key={c}>
                      <input
                        className={`input !min-h-9 !py-1 text-sm ${r === 0 ? 'font-bold' : ''}`}
                        aria-label={
                          r === 0
                            ? `Cabeçalho da coluna ${c + 1}`
                            : `Linha ${r}, coluna ${c + 1}`
                        }
                        value={cell}
                        onChange={(e) => setCell(r, c, e.target.value)}
                      />
                    </td>
                  ))}
                  <td>
                    {r > 0 && (
                      <button
                        type="button"
                        className="btn btn-ghost !min-h-9 !px-2 text-xs"
                        onClick={() => removeRow(r)}
                        disabled={rows.length <= 2}
                        aria-label={`Remover linha ${r}`}
                      >
                        ×
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Importar">
          <Field
            label="Cole CSV, TSV ou uma tabela Markdown"
            htmlFor={`${id}-paste`}
            hint="Dá pra copiar células direto do Excel ou do Planilhas Google. Separador detectado sozinho."
          >
            <textarea
              id={`${id}-paste`}
              className="input min-h-40 font-mono text-sm"
              spellCheck={false}
              value={paste}
              onChange={(e) => setPaste(e.target.value)}
            />
          </Field>
          <button
            type="button"
            className="btn btn-primary mt-3"
            onClick={doImport}
            disabled={paste.trim() === ''}
          >
            Importar para a tabela
          </button>
          {importError && (
            <p role="alert" className="mt-2 text-sm text-danger">
              {importError}
            </p>
          )}
        </Panel>

        <Panel
          title="Markdown"
          actions={
            <>
              <CopyButton value={markdown} />
              <button
                type="button"
                className="btn btn-ghost !min-h-9 !px-3 text-sm"
                onClick={() =>
                  downloadText(markdown, 'tabela.md', 'text/markdown')
                }
              >
                Baixar .md
              </button>
            </>
          }
        >
          <label className="mb-3 flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={pretty}
              onChange={(e) => setPretty(e.target.checked)}
            />
            Alinhar colunas com espaços
          </label>
          <pre
            className="overflow-x-auto rounded-xl border border-line bg-bg p-4 font-mono text-sm"
            aria-live="polite"
          >
            {markdown}
          </pre>
        </Panel>
      </div>
    </div>
  );
}
