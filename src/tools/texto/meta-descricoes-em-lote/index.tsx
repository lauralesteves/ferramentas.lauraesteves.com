import { useDeferredValue, useId, useMemo, useState } from 'react';
import {
  CopyButton,
  Field,
  Panel,
  Segmented,
  Stat,
  StatGrid,
} from '../../../components/ui';
import { downloadText } from '../../../lib/download';
import { formatNumber } from '../../../lib/format';
import {
  buildRows,
  exportCsv,
  type InputFormat,
  MIN_GOOD,
  parsePages,
  type Status,
  TITLE_MAX,
} from './lib';

const SAMPLE = `Pão de queijo mineiro | Aprenda a fazer pão de queijo mineiro em casa com polvilho azedo, queijo canastra e leite. Receita testada, rende 30 unidades e fica pronta em 40 minutos. Dicas de congelamento no final.
Bolo de cenoura | Bolo fofinho de cenoura com cobertura de chocolate.
/contato | Fale com a gente | Mande sua dúvida, sugestão ou proposta de parceria pelo formulário. Respondemos em até dois dias úteis, de segunda a sexta, e todas as mensagens são lidas por uma pessoa de verdade.`;

const STATUS_STYLE: Record<Status, string> = {
  vazia: 'text-danger',
  curta: 'text-amber',
  boa: 'text-green',
  longa: 'text-danger',
};

export default function MetaDescricoesEmLote() {
  const id = useId();
  const [input, setInput] = useState(SAMPLE);
  const [format, setFormat] = useState<InputFormat>('linhas');
  const [maxChars, setMaxChars] = useState(155);
  const [maxWords, setMaxWords] = useState(0);
  const [ellipsis, setEllipsis] = useState(true);
  const [delimiter, setDelimiter] = useState<',' | ';'>(';');
  const deferred = useDeferredValue(input);

  const limit = Math.max(50, Math.min(320, maxChars || 155));
  const rows = useMemo(
    () =>
      buildRows(parsePages(deferred, format), {
        maxChars: limit,
        maxWords,
        ellipsis,
      }),
    [deferred, format, limit, maxWords, ellipsis],
  );
  const counts = {
    boa: rows.filter((r) => r.status === 'boa').length,
    curta: rows.filter((r) => r.status === 'curta' || r.status === 'vazia')
      .length,
    cortadas: rows.filter((r) => r.truncated).length,
    titulos: rows.filter((r) => r.titleTooLong).length,
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <Panel title="Páginas">
          <div className="flex flex-col gap-3">
            <Segmented
              label="Formato da entrada"
              value={format}
              onChange={setFormat}
              options={[
                { value: 'linhas', label: 'Linhas com |' },
                { value: 'csv', label: 'CSV' },
              ]}
            />
            <Field
              label="Uma página por linha"
              htmlFor={`${id}-in`}
              hint={
                format === 'linhas'
                  ? 'Use “título | texto” ou “url | título | texto”. Só o texto também vale.'
                  : 'Com cabeçalho (url, titulo, texto/descricao) em qualquer ordem, ou sem cabeçalho na ordem título, texto. Vírgula, ponto e vírgula ou tab.'
              }
            >
              <textarea
                id={`${id}-in`}
                className="input min-h-64 font-mono text-sm"
                spellCheck={false}
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
            </Field>
          </div>
        </Panel>

        <Panel title="Regras">
          <div className="flex flex-col gap-3">
            <Field
              label="Limite de caracteres"
              htmlFor={`${id}-max`}
              hint="O Google costuma mostrar até uns 155 caracteres no celular e 160 no computador."
            >
              <input
                id={`${id}-max`}
                className="input"
                type="number"
                min={50}
                max={320}
                value={maxChars}
                onChange={(e) => setMaxChars(Number(e.target.value))}
              />
            </Field>
            <Field
              label="Limite de palavras"
              htmlFor={`${id}-words`}
              hint="0 = sem limite."
            >
              <input
                id={`${id}-words`}
                className="input"
                type="number"
                min={0}
                value={maxWords}
                onChange={(e) =>
                  setMaxWords(Math.max(0, Number(e.target.value) || 0))
                }
              />
            </Field>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={ellipsis}
                onChange={(e) => setEllipsis(e.target.checked)}
              />
              Pôr reticências (…) quando cortar
            </label>
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">
                Separador do CSV exportado
              </span>
              <Segmented
                label="Separador do CSV exportado"
                value={delimiter}
                onChange={setDelimiter}
                options={[
                  { value: ';', label: 'ponto e vírgula (Excel)' },
                  { value: ',', label: 'vírgula' },
                ]}
              />
            </div>
            <button
              type="button"
              className="btn btn-primary"
              disabled={rows.length === 0}
              onClick={() =>
                downloadText(
                  exportCsv(rows, delimiter),
                  'meta-descricoes.csv',
                  'text/csv',
                )
              }
            >
              Exportar CSV
            </button>
          </div>
        </Panel>
      </div>

      <Panel
        title="Meta descrições"
        actions={
          <CopyButton
            value={rows.map((r) => r.description).join('\n')}
            label="Copiar todas"
          />
        }
      >
        <div aria-live="polite">
          <StatGrid>
            <Stat label="Páginas" value={formatNumber(rows.length)} />
            <Stat label="Boas" value={formatNumber(counts.boa)} highlight />
            <Stat
              label="Curtas"
              value={formatNumber(counts.curta)}
              hint={`menos de ${MIN_GOOD}`}
            />
            <Stat label="Cortadas" value={formatNumber(counts.cortadas)} />
            {counts.titulos > 0 && (
              <Stat
                label="Títulos longos"
                value={formatNumber(counts.titulos)}
                hint={`mais de ${TITLE_MAX}`}
              />
            )}
          </StatGrid>
        </div>

        {rows.length === 0 ? (
          <p className="mt-4 text-muted">
            Cole as páginas para gerar as descrições.
          </p>
        ) : (
          <ol className="mt-4 grid gap-3">
            {rows.map((row, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: linhas da entrada são posicionais
              <li key={i} className="rounded-xl border border-line bg-bg p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    {row.url && (
                      <p className="truncate font-mono text-xs text-muted">
                        {row.url}
                      </p>
                    )}
                    <p className="font-bold break-words text-cyan">
                      {row.title || (
                        <span className="font-normal text-muted">
                          Sem título
                        </span>
                      )}
                    </p>
                    {row.titleTooLong && (
                      <p className="text-xs text-amber">
                        Título com {row.titleChars} caracteres: o Google pode
                        cortar depois de {TITLE_MAX}.
                      </p>
                    )}
                  </div>
                  <CopyButton value={row.description} />
                </div>
                <p className="mt-2 break-words">
                  {row.description || <span className="text-muted">—</span>}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <div
                    className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2"
                    aria-hidden="true"
                  >
                    <div
                      className={`h-1.5 rounded-full ${row.status === 'boa' ? 'bg-green' : row.status === 'curta' ? 'bg-amber' : 'bg-danger'}`}
                      style={{
                        width: `${Math.min(100, (row.chars / limit) * 100)}%`,
                      }}
                    />
                  </div>
                  <p className={`shrink-0 text-xs ${STATUS_STYLE[row.status]}`}>
                    {row.chars}/{limit} · {row.words} palavras · {row.status}
                    {row.truncated ? ' · cortada' : ''}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </Panel>
    </div>
  );
}
