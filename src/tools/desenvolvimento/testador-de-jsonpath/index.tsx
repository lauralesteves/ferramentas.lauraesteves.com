import { useId, useMemo, useState } from 'react';
import {
  CopyButton,
  Field,
  FileDrop,
  Panel,
  Segmented,
} from '../../../components/ui';
import { formatNumber } from '../../../lib/format';
import { ErrorBox } from '../_shared/b-ui';
import { EXAMPLES, runJsonPath, SAMPLE } from './lib';

type View = 'values' | 'paths';

const preview = (value: unknown): string => {
  const text = JSON.stringify(value);
  if (text === undefined) return 'undefined';
  return text.length > 120 ? `${text.slice(0, 117)}…` : text;
};

export default function TestadorDeJsonpath() {
  const id = useId();
  const [json, setJson] = useState(SAMPLE);
  const [path, setPath] = useState('$.loja.livros[?(@.preco < 50)].titulo');
  const [view, setView] = useState<View>('values');

  const result = useMemo(() => runJsonPath(json, path), [json, path]);
  const valuesText = useMemo(
    () =>
      JSON.stringify(
        result.matches.map((m) => m.value),
        null,
        2,
      ),
    [result],
  );
  const pathsText = result.matches.map((m) => m.path).join('\n');

  return (
    <div className="flex flex-col gap-4">
      <Panel title="Expressão">
        <div className="flex flex-col gap-3">
          <Field
            label="JSONPath"
            htmlFor={`${id}-path`}
            hint="Comece com $. Filtros como [?(@.preco < 50)] são avaliados em modo seguro."
          >
            <input
              id={`${id}-path`}
              className="input font-mono"
              spellCheck={false}
              autoComplete="off"
              value={path}
              onChange={(e) => setPath(e.target.value)}
            />
          </Field>
          <details>
            <summary className="cursor-pointer text-sm text-cyan">
              Exemplos
            </summary>
            <ul className="mt-2 grid gap-1 sm:grid-cols-2">
              {EXAMPLES.map((ex) => (
                <li key={ex.path}>
                  <button
                    type="button"
                    className="w-full rounded-lg px-2 py-1.5 text-left text-sm hover:bg-surface-2"
                    onClick={() => setPath(ex.path)}
                  >
                    <code className="block font-mono text-xs text-cyan">
                      {ex.path}
                    </code>
                    <span className="text-xs text-muted">{ex.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </details>
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="JSON">
          <div className="flex flex-col gap-3">
            <label htmlFor={`${id}-json`} className="sr-only">
              Documento JSON
            </label>
            <textarea
              id={`${id}-json`}
              className="input min-h-96 font-mono text-sm"
              spellCheck={false}
              value={json}
              onChange={(e) => setJson(e.target.value)}
            />
            <FileDrop
              accept=".json,application/json"
              label="Ou solte um arquivo .json"
              onFiles={async ([file]) => setJson(await file.text())}
            />
          </div>
        </Panel>

        <Panel
          title="Resultado"
          actions={
            <CopyButton value={view === 'values' ? valuesText : pathsText} />
          }
        >
          <div className="flex flex-col gap-3">
            <div aria-live="polite" className="flex flex-col gap-2">
              {result.jsonError && (
                <ErrorBox>JSON inválido: {result.jsonError}</ErrorBox>
              )}
              {result.pathError && (
                <ErrorBox>Expressão inválida: {result.pathError}</ErrorBox>
              )}
              {!result.jsonError && !result.pathError && (
                <p className="text-sm text-text">
                  <strong className="gradient-text font-title text-lg">
                    {formatNumber(result.matches.length)}
                  </strong>{' '}
                  {result.matches.length === 1 ? 'resultado' : 'resultados'}
                </p>
              )}
            </div>
            <Segmented<View>
              label="Mostrar"
              value={view}
              onChange={setView}
              options={[
                { value: 'values', label: 'Valores' },
                { value: 'paths', label: 'Caminhos' },
              ]}
            />
            {view === 'values' ? (
              <>
                <label htmlFor={`${id}-values`} className="sr-only">
                  Valores encontrados
                </label>
                <textarea
                  id={`${id}-values`}
                  className="input min-h-80 font-mono text-sm"
                  readOnly
                  spellCheck={false}
                  value={result.matches.length ? valuesText : ''}
                />
              </>
            ) : (
              <div className="max-h-96 overflow-auto rounded-xl border border-line">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-surface-2 text-muted">
                    <tr>
                      <th scope="col" className="px-2 py-1.5">
                        Caminho
                      </th>
                      <th scope="col" className="px-2 py-1.5">
                        Valor
                      </th>
                    </tr>
                  </thead>
                  <tbody className="font-mono">
                    {result.matches.map((m) => (
                      <tr
                        key={m.normalized}
                        className="border-t border-line align-top"
                      >
                        <td className="px-2 py-1.5 text-cyan">
                          {m.path}
                          <span className="block text-muted">
                            {m.pointer || '/'}
                          </span>
                        </td>
                        <td className="break-all px-2 py-1.5">
                          {preview(m.value)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
}
