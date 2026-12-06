import { useId, useMemo, useState } from 'react';
import {
  CopyButton,
  Field,
  FileDrop,
  Panel,
  Stat,
  StatGrid,
} from '../../../components/ui';
import { downloadText } from '../../../lib/download';
import { formatNumber } from '../../../lib/format';
import { DELIMITERS, type Delimiter } from '../_shared/b-csv';
import { Check, CsvPreview, ErrorBox } from '../_shared/b-ui';
import { type ArrayMode, defaultOptions, jsonToCsv } from './lib';

const EXAMPLE = `[
  {
    "nome": "Ana Souza",
    "email": "ana@exemplo.com.br",
    "endereco": { "cidade": "São Paulo", "uf": "SP" },
    "saldo": 1520.75,
    "tags": ["cliente", "vip"]
  },
  {
    "nome": "Bruno Lima",
    "email": "bruno@exemplo.com.br",
    "endereco": { "cidade": "Recife", "uf": "PE" },
    "saldo": 89.9,
    "tags": ["cliente"]
  }
]`;

export default function JsonParaCsv() {
  const id = useId();
  const [input, setInput] = useState(EXAMPLE);
  const [delimiter, setDelimiter] = useState<Delimiter>(',');
  const [arrays, setArrays] = useState<ArrayMode>('index');
  const [header, setHeader] = useState(true);
  const [quoteAll, setQuoteAll] = useState(false);
  const [decimalComma, setDecimalComma] = useState(false);
  const [bom, setBom] = useState(true);
  const [crlf, setCrlf] = useState(false);

  const result = useMemo(
    () =>
      jsonToCsv(input, {
        ...defaultOptions,
        delimiter,
        arrays,
        header,
        quoteAll,
        decimalComma,
        lineEnding: crlf ? '\r\n' : '\n',
      }),
    [input, delimiter, arrays, header, quoteAll, decimalComma, crlf],
  );

  const pickDelimiter = (d: Delimiter) => {
    setDelimiter(d);
    // Planilhas em pt-BR usam ; como separador e vírgula decimal.
    setDecimalComma(d === ';');
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="JSON de entrada">
        <div className="flex flex-col gap-3">
          <Field
            label="Lista de objetos em JSON"
            htmlFor={`${id}-in`}
            hint="Objetos aninhados viram colunas com ponto, como endereco.cidade."
          >
            <textarea
              id={`${id}-in`}
              className="input min-h-72 font-mono text-sm"
              spellCheck={false}
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
          </Field>
          <FileDrop
            accept=".json,application/json"
            label="Ou solte um arquivo .json"
            onFiles={async ([file]) => setInput(await file.text())}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setInput('')}
            >
              Limpar
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setInput(EXAMPLE)}
            >
              Exemplo
            </button>
          </div>
        </div>
      </Panel>

      <div className="flex flex-col gap-4">
        <Panel title="Opções">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Delimitador" htmlFor={`${id}-delim`}>
              <select
                id={`${id}-delim`}
                className="input"
                value={delimiter}
                onChange={(e) => pickDelimiter(e.target.value as Delimiter)}
              >
                {DELIMITERS.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Listas" htmlFor={`${id}-arr`}>
              <select
                id={`${id}-arr`}
                className="input"
                value={arrays}
                onChange={(e) => setArrays(e.target.value as ArrayMode)}
              >
                <option value="index">Uma coluna por item (tags.0)</option>
                <option value="join">Itens juntos (a | b)</option>
                <option value="json">Texto JSON</option>
              </select>
            </Field>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <Check
              label="Linha de cabeçalho"
              checked={header}
              onChange={setHeader}
            />
            <Check
              label="Aspas em todos os campos"
              checked={quoteAll}
              onChange={setQuoteAll}
            />
            <Check
              label="Vírgula decimal (12,5)"
              checked={decimalComma}
              onChange={setDecimalComma}
            />
            <Check
              label="Quebra de linha do Windows (CRLF)"
              checked={crlf}
              onChange={setCrlf}
            />
            <Check
              label="BOM no arquivo baixado"
              hint="Faz o Excel abrir os acentos certinho."
              checked={bom}
              onChange={setBom}
            />
          </div>
        </Panel>

        <Panel
          title="CSV"
          actions={
            <>
              <CopyButton value={result.csv} />
              <button
                type="button"
                className="btn btn-primary !min-h-9 text-sm"
                disabled={!result.csv}
                onClick={() =>
                  downloadText(
                    (bom ? '﻿' : '') + result.csv,
                    'dados.csv',
                    'text/csv',
                  )
                }
              >
                Baixar .csv
              </button>
            </>
          }
        >
          <div className="flex flex-col gap-3" aria-live="polite">
            {result.error ? (
              <ErrorBox>{result.error}</ErrorBox>
            ) : (
              <StatGrid>
                <Stat label="Registros" value={formatNumber(result.records)} />
                <Stat
                  label="Colunas"
                  value={formatNumber(result.columns.length)}
                />
              </StatGrid>
            )}
            <label htmlFor={`${id}-out`} className="sr-only">
              CSV gerado
            </label>
            <textarea
              id={`${id}-out`}
              className="input min-h-48 font-mono text-sm"
              readOnly
              spellCheck={false}
              value={result.csv}
            />
            <CsvPreview rows={result.rows} header={header} />
          </div>
        </Panel>
      </div>
    </div>
  );
}
