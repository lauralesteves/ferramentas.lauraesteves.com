import { useId, useMemo, useState } from 'react';
import {
  CopyButton,
  Field,
  FileDrop,
  Panel,
  Segmented,
  Stat,
  StatGrid,
} from '../../../components/ui';
import { downloadText } from '../../../lib/download';
import { formatNumber } from '../../../lib/format';
import { DELIMITERS, delimiterName } from '../_shared/b-csv';
import { Check, CsvPreview, WarningBox } from '../_shared/b-ui';
import { type CsvToJsonOptions, csvToJson, defaultOptions } from './lib';

const EXAMPLE = `nome;email;cidade;saldo;ativo;cep
Ana Souza;ana@exemplo.com.br;São Paulo;1.520,75;true;01310-100
"Lima; Bruno";bruno@exemplo.com.br;Recife;89,90;false;50010-000
Carla Dias;carla@exemplo.com.br;"Belo
Horizonte";0;true;30130-000`;

type Indent = '2' | '4' | '0';

export default function CsvParaJson() {
  const id = useId();
  const [input, setInput] = useState(EXAMPLE);
  const [delimiter, setDelimiter] =
    useState<CsvToJsonOptions['delimiter']>('auto');
  const [header, setHeader] = useState(true);
  const [inferTypes, setInferTypes] = useState(true);
  const [brazilianNumbers, setBrazilianNumbers] = useState(true);
  const [nest, setNest] = useState(false);
  const [trim, setTrim] = useState(true);
  const [shape, setShape] = useState<CsvToJsonOptions['shape']>('objects');
  const [indent, setIndent] = useState<Indent>('2');

  const result = useMemo(
    () =>
      csvToJson(input, {
        ...defaultOptions,
        delimiter,
        header,
        inferTypes,
        brazilianNumbers,
        nest,
        trim,
        shape,
        indent: Number(indent),
      }),
    [
      input,
      delimiter,
      header,
      inferTypes,
      brazilianNumbers,
      nest,
      trim,
      shape,
      indent,
    ],
  );

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="flex flex-col gap-4">
        <Panel title="CSV de entrada">
          <div className="flex flex-col gap-3">
            <Field
              label="Conteúdo CSV"
              htmlFor={`${id}-in`}
              hint="Aspas e quebras de linha dentro de aspas são respeitadas."
            >
              <textarea
                id={`${id}-in`}
                className="input min-h-64 font-mono text-sm"
                spellCheck={false}
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
            </Field>
            <FileDrop
              accept=".csv,.tsv,.txt,text/csv"
              label="Ou solte um arquivo .csv"
              onFiles={async ([file]) => setInput(await file.text())}
            />
          </div>
        </Panel>
        <Panel title="Opções">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Delimitador"
              htmlFor={`${id}-delim`}
              hint={
                delimiter === 'auto'
                  ? `Detectado: ${delimiterName(result.delimiter)}`
                  : undefined
              }
            >
              <select
                id={`${id}-delim`}
                className="input"
                value={delimiter}
                onChange={(e) =>
                  setDelimiter(e.target.value as CsvToJsonOptions['delimiter'])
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
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-text">
                Recuo do JSON
              </span>
              <Segmented<Indent>
                label="Recuo do JSON"
                value={indent}
                onChange={setIndent}
                options={[
                  { value: '2', label: '2 espaços' },
                  { value: '4', label: '4 espaços' },
                  { value: '0', label: 'Compacto' },
                ]}
              />
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <span className="text-sm font-medium text-text">Formato</span>
              <Segmented<CsvToJsonOptions['shape']>
                label="Formato"
                value={shape}
                onChange={setShape}
                options={[
                  { value: 'objects', label: 'Lista de objetos' },
                  { value: 'arrays', label: 'Lista de listas' },
                ]}
              />
            </div>
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <Check
              label="Primeira linha é cabeçalho"
              checked={header}
              onChange={setHeader}
            />
            <Check
              label="Detectar números, true/false e vazio"
              checked={inferTypes}
              onChange={setInferTypes}
            />
            <Check
              label="Números no formato brasileiro"
              hint="Lê 1.234,56 como 1234.56."
              checked={brazilianNumbers}
              onChange={setBrazilianNumbers}
            />
            <Check
              label="Aninhar colunas com ponto"
              hint="endereco.cidade vira { endereco: { cidade } }."
              checked={nest}
              onChange={setNest}
            />
            <Check
              label="Remover espaços nas pontas"
              checked={trim}
              onChange={setTrim}
            />
          </div>
        </Panel>
      </div>

      <Panel
        title="JSON"
        actions={
          <>
            <CopyButton value={result.json} />
            <button
              type="button"
              className="btn btn-primary !min-h-9 text-sm"
              disabled={!result.json}
              onClick={() =>
                downloadText(result.json, 'dados.json', 'application/json')
              }
            >
              Baixar .json
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-3" aria-live="polite">
          {result.error && <WarningBox>{result.error}</WarningBox>}
          <StatGrid>
            <Stat label="Registros" value={formatNumber(result.records)} />
            <Stat label="Colunas" value={formatNumber(result.columns)} />
          </StatGrid>
          <CsvPreview rows={result.rows} header={header} max={5} />
          <label htmlFor={`${id}-out`} className="sr-only">
            JSON gerado
          </label>
          <textarea
            id={`${id}-out`}
            className="input min-h-96 font-mono text-sm"
            readOnly
            spellCheck={false}
            value={result.json}
          />
        </div>
      </Panel>
    </div>
  );
}
