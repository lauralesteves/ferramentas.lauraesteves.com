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
import { DELIMITERS, type Delimiter, delimiterName } from '../_shared/b-csv';
import { Check, CsvPreview, WarningBox } from '../_shared/b-ui';
import { type ConvertOptions, convertDelimiter, type DecimalMode } from './lib';

const EXAMPLE = `produto;categoria;preço;estoque
Café torrado 500 g;Mercearia;24,90;120
"Pão de queijo; congelado";Congelados;18,50;45
Açúcar 1 kg;Mercearia;5,79;300`;

export default function ConversorDeDelimitadorCsv() {
  const id = useId();
  const [input, setInput] = useState(EXAMPLE);
  const [fileName, setFileName] = useState('dados');
  const [from, setFrom] = useState<ConvertOptions['from']>('auto');
  const [to, setTo] = useState<Delimiter>(',');
  const [decimal, setDecimal] = useState<DecimalMode>('toDot');
  const [quoteAll, setQuoteAll] = useState(false);
  const [crlf, setCrlf] = useState(false);
  const [bom, setBom] = useState(true);

  const result = useMemo(
    () =>
      convertDelimiter(input, {
        from,
        to,
        decimal,
        quoteAll,
        lineEnding: crlf ? '\r\n' : '\n',
      }),
    [input, from, to, decimal, quoteAll, crlf],
  );

  const swap = () => {
    setFrom(to);
    setTo(result.from);
    setInput(result.output);
    setDecimal(
      decimal === 'toDot'
        ? 'toComma'
        : decimal === 'toComma'
          ? 'toDot'
          : 'keep',
    );
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="flex flex-col gap-4">
        <Panel title="CSV de entrada">
          <div className="flex flex-col gap-3">
            <Field label="Conteúdo CSV" htmlFor={`${id}-in`}>
              <textarea
                id={`${id}-in`}
                className="input min-h-60 font-mono text-sm"
                spellCheck={false}
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
            </Field>
            <FileDrop
              accept=".csv,.tsv,.txt,text/csv"
              label="Ou solte um arquivo .csv"
              onFiles={async ([file]) => {
                setFileName(file.name.replace(/\.[^.]+$/, '') || 'dados');
                setInput(await file.text());
              }}
            />
          </div>
        </Panel>
        <Panel title="Conversão">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="De"
              htmlFor={`${id}-from`}
              hint={
                from === 'auto'
                  ? `Detectado: ${delimiterName(result.from)}`
                  : undefined
              }
            >
              <select
                id={`${id}-from`}
                className="input"
                value={from}
                onChange={(e) =>
                  setFrom(e.target.value as ConvertOptions['from'])
                }
              >
                <option value="auto">Detectar automaticamente</option>
                {DELIMITERS.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Para" htmlFor={`${id}-to`}>
              <select
                id={`${id}-to`}
                className="input"
                value={to}
                onChange={(e) => setTo(e.target.value as Delimiter)}
              >
                {DELIMITERS.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              label="Separador decimal"
              htmlFor={`${id}-dec`}
              className="sm:col-span-2"
            >
              <select
                id={`${id}-dec`}
                className="input"
                value={decimal}
                onChange={(e) => setDecimal(e.target.value as DecimalMode)}
              >
                <option value="keep">Manter como está</option>
                <option value="toDot">
                  Vírgula para ponto (12,50 → 12.50)
                </option>
                <option value="toComma">
                  Ponto para vírgula (12.50 → 12,50)
                </option>
              </select>
            </Field>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <Check
              label="Aspas em todos os campos"
              checked={quoteAll}
              onChange={setQuoteAll}
            />
            <Check
              label="Quebra de linha do Windows (CRLF)"
              checked={crlf}
              onChange={setCrlf}
            />
            <Check
              label="BOM no arquivo baixado"
              hint="Ajuda o Excel a reconhecer os acentos."
              checked={bom}
              onChange={setBom}
            />
          </div>
          <button type="button" className="btn btn-ghost mt-4" onClick={swap}>
            Inverter (usar saída como entrada)
          </button>
        </Panel>
      </div>

      <Panel
        title="Resultado"
        actions={
          <>
            <CopyButton value={result.output} />
            <button
              type="button"
              className="btn btn-primary !min-h-9 text-sm"
              disabled={!result.output}
              onClick={() =>
                downloadText(
                  (bom ? '﻿' : '') + result.output,
                  `${fileName}${to === '\t' ? '.tsv' : '.csv'}`,
                  to === '\t' ? 'text/tab-separated-values' : 'text/csv',
                )
              }
            >
              Baixar
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-3" aria-live="polite">
          {result.error && <WarningBox>{result.error}</WarningBox>}
          {result.ragged.length > 0 && (
            <WarningBox>
              {result.ragged.length === 1 ? 'A linha' : 'As linhas'}{' '}
              {result.ragged.slice(0, 10).join(', ')}
              {result.ragged.length > 10 ? '…' : ''} têm número de colunas
              diferente do cabeçalho.
            </WarningBox>
          )}
          <StatGrid>
            <Stat label="Linhas" value={formatNumber(result.rows.length)} />
            <Stat label="Colunas" value={formatNumber(result.columns)} />
          </StatGrid>
          <label htmlFor={`${id}-out`} className="sr-only">
            CSV convertido
          </label>
          <textarea
            id={`${id}-out`}
            className="input min-h-60 font-mono text-sm"
            readOnly
            spellCheck={false}
            value={result.output}
          />
          <CsvPreview rows={result.rows} />
        </div>
      </Panel>
    </div>
  );
}
