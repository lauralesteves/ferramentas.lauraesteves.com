import { useId, useMemo, useState } from 'react';
import { CopyButton, Field, Panel, Segmented } from '../../../components/ui';
import { downloadText } from '../../../lib/download';
import { formatBytes } from '../../../lib/format';
import {
  codeFrame,
  type JsonIndent,
  parseJson,
  stringifyJson,
} from '../_shared/a-json';
import { Check, Notice } from '../_shared/a-ui';

const EXAMPLE =
  '{"nome":"Laura","ativo":true,"tags":["dev","design"],"endereco":{"cidade":"São Paulo","uf":"SP"},"pontos":42}';

const INDENTS: { value: JsonIndent; label: string }[] = [
  { value: '2', label: '2 espaços' },
  { value: '4', label: '4 espaços' },
  { value: 'tab', label: 'Tab' },
  { value: 'min', label: 'Minificado' },
];

export default function FormatadorDeJson() {
  const id = useId();
  const [input, setInput] = useState(EXAMPLE);
  const [indent, setIndent] = useState<JsonIndent>('2');
  const [sortKeys, setSortKeys] = useState(false);

  const result = useMemo(() => parseJson(input), [input]);
  const output = result.ok ? stringifyJson(result.value, indent, sortKeys) : '';
  const bytes = (s: string) => new TextEncoder().encode(s).length;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel
        title="JSON de entrada"
        actions={
          <>
            <button
              type="button"
              className="btn btn-ghost !min-h-9 !px-3 text-sm"
              onClick={() => setInput(EXAMPLE)}
            >
              Exemplo
            </button>
            <button
              type="button"
              className="btn btn-ghost !min-h-9 !px-3 text-sm"
              onClick={() => setInput('')}
              disabled={!input}
            >
              Limpar
            </button>
          </>
        }
      >
        <Field label="Cole ou digite o JSON" htmlFor={`${id}-in`}>
          <textarea
            id={`${id}-in`}
            className="input min-h-80 font-mono text-sm"
            spellCheck={false}
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
        </Field>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Segmented
            label="Indentação"
            value={indent}
            options={INDENTS}
            onChange={setIndent}
          />
          <Check
            label="Ordenar chaves"
            checked={sortKeys}
            onChange={setSortKeys}
          />
        </div>
      </Panel>

      <Panel
        title="Resultado"
        actions={
          <>
            <CopyButton value={output} />
            <button
              type="button"
              className="btn btn-ghost !min-h-9 !px-3 text-sm"
              disabled={!output}
              onClick={() =>
                downloadText(output, 'formatado.json', 'application/json')
              }
            >
              Baixar
            </button>
          </>
        }
      >
        <div aria-live="polite" className="flex flex-col gap-3">
          {input.trim() === '' ? (
            <Notice tone="info">Cole um JSON para formatar.</Notice>
          ) : result.ok ? (
            <>
              <Notice tone="ok" title="JSON válido">
                {formatBytes(bytes(input))} na entrada,{' '}
                {formatBytes(bytes(output))} no resultado.
              </Notice>
              {result.warnings.map((w) => (
                <Notice key={w.offset} tone="warn">
                  Linha {w.line}, coluna {w.column}: {w.message}
                </Notice>
              ))}
            </>
          ) : (
            <Notice
              tone="error"
              title={`Erro na linha ${result.error.line}, coluna ${result.error.column}`}
            >
              <p>{result.error.message}</p>
              <pre className="mt-2 overflow-x-auto font-mono text-xs text-muted">
                {codeFrame(input, result.error.line, result.error.column)}
              </pre>
            </Notice>
          )}
        </div>
        <label htmlFor={`${id}-out`} className="sr-only">
          JSON formatado
        </label>
        <textarea
          id={`${id}-out`}
          className="input mt-3 min-h-80 font-mono text-sm"
          readOnly
          spellCheck={false}
          value={output}
        />
      </Panel>
    </div>
  );
}
