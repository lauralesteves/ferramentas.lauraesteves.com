import { useDeferredValue, useId, useMemo, useState } from 'react';
import type { SqlLanguage } from 'sql-formatter';
import { CopyButton, Field, Panel, Segmented } from '../../../components/ui';
import { downloadText } from '../../../lib/download';
import { Notice } from '../_shared/a-ui';
import {
  DIALECTS,
  describeSqlError,
  formatSql,
  type Indent,
  type KeywordCase,
  minifySql,
} from './lib';

const EXAMPLE =
  "select p.id, p.nome, sum(i.quantidade * i.preco) as total from pedidos p inner join itens i on i.pedido_id = p.id where p.criado_em >= '2024-01-01' and p.status in ('pago', 'enviado') group by p.id, p.nome having sum(i.quantidade) > 2 order by total desc limit 10;";

type Mode = 'format' | 'minify';

export default function FormatadorDeSql() {
  const id = useId();
  const [input, setInput] = useState(EXAMPLE);
  const [mode, setMode] = useState<Mode>('format');
  const [dialect, setDialect] = useState<SqlLanguage>('sql');
  const [keywordCase, setKeywordCase] = useState<KeywordCase>('upper');
  const [indent, setIndent] = useState<Indent>('2');
  const deferred = useDeferredValue(input);

  const result = useMemo(() => {
    if (!deferred.trim()) return { output: '' };
    if (mode === 'minify') return { output: minifySql(deferred) };
    try {
      return { output: formatSql(deferred, { dialect, keywordCase, indent }) };
    } catch (error) {
      return { output: '', error: describeSqlError((error as Error).message) };
    }
  }, [deferred, mode, dialect, keywordCase, indent]);

  return (
    <div className="flex flex-col gap-4">
      <Panel title="Opções">
        <div className="flex flex-wrap items-end gap-4">
          <Segmented
            label="Modo"
            value={mode}
            options={[
              { value: 'format', label: 'Formatar' },
              { value: 'minify', label: 'Uma linha só' },
            ]}
            onChange={setMode}
          />
          {mode === 'format' && (
            <>
              <Field label="Dialeto" htmlFor={`${id}-d`} className="min-w-48">
                <select
                  id={`${id}-d`}
                  className="input"
                  value={dialect}
                  onChange={(e) => setDialect(e.target.value as SqlLanguage)}
                >
                  {DIALECTS.map((d) => (
                    <option key={d.value} value={d.value}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field
                label="Palavras-chave"
                htmlFor={`${id}-k`}
                className="min-w-40"
              >
                <select
                  id={`${id}-k`}
                  className="input"
                  value={keywordCase}
                  onChange={(e) =>
                    setKeywordCase(e.target.value as KeywordCase)
                  }
                >
                  <option value="upper">MAIÚSCULAS</option>
                  <option value="lower">minúsculas</option>
                  <option value="preserve">Como estão</option>
                </select>
              </Field>
              <Field
                label="Indentação"
                htmlFor={`${id}-i`}
                className="min-w-36"
              >
                <select
                  id={`${id}-i`}
                  className="input"
                  value={indent}
                  onChange={(e) => setIndent(e.target.value as Indent)}
                >
                  <option value="2">2 espaços</option>
                  <option value="4">4 espaços</option>
                  <option value="tab">Tab</option>
                </select>
              </Field>
            </>
          )}
        </div>
      </Panel>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title="SQL"
          actions={
            <button
              type="button"
              className="btn btn-ghost !min-h-9 !px-3 text-sm"
              onClick={() => setInput('')}
              disabled={!input}
            >
              Limpar
            </button>
          }
        >
          <Field label="Cole a consulta" htmlFor={`${id}-in`}>
            <textarea
              id={`${id}-in`}
              className="input min-h-96 font-mono text-sm"
              spellCheck={false}
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
          </Field>
        </Panel>
        <Panel
          title="Resultado"
          actions={
            <>
              <CopyButton value={result.output} />
              <button
                type="button"
                className="btn btn-ghost !min-h-9 !px-3 text-sm"
                disabled={!result.output}
                onClick={() =>
                  downloadText(result.output, 'consulta.sql', 'application/sql')
                }
              >
                Baixar
              </button>
            </>
          }
        >
          <div aria-live="polite" className="flex flex-col gap-3">
            {result.error && (
              <Notice tone="error" title="Erro de sintaxe">
                {result.error}
              </Notice>
            )}
            <label htmlFor={`${id}-out`} className="sr-only">
              SQL formatado
            </label>
            <textarea
              id={`${id}-out`}
              className="input min-h-96 font-mono text-sm"
              readOnly
              spellCheck={false}
              value={result.output}
            />
          </div>
        </Panel>
      </div>
    </div>
  );
}
