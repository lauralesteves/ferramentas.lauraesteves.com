import { useEffect, useId, useState } from 'react';
import { CopyButton, Field, Panel } from '../../../components/ui';
import { downloadText } from '../../../lib/download';
import { codeFrame } from '../_shared/a-json';
import { Check, Notice } from '../_shared/a-ui';
import {
  BeautifyError,
  type BeautifyOptions,
  beautify,
  guessLanguage,
  LANGUAGES,
  type Language,
} from './lib';

const EXAMPLE =
  // biome-ignore lint/suspicious/noTemplateCurlyInString: o exemplo é código JavaScript com template string
  "const pedidos=[{id:1,cliente:'Ana',total:129.9},{id:2,cliente:'Bruno',total:59.5}];function totalGeral(lista){return lista.reduce((soma,p)=>soma+p.total,0)}console.log(`Total: R$ ${totalGeral(pedidos).toFixed(2)}`)";

const EXT: Record<Language, string> = {
  json: 'json',
  javascript: 'js',
  typescript: 'ts',
  css: 'css',
  scss: 'scss',
  html: 'html',
  xml: 'xml',
  sql: 'sql',
};

type Choice = Language | 'auto';

type State =
  | { kind: 'idle' }
  | { kind: 'busy' }
  | { kind: 'done'; output: string; language: Language }
  | { kind: 'error'; message: string; line?: number; column?: number };

export default function EmbelezadorDeCodigo() {
  const id = useId();
  const [input, setInput] = useState(EXAMPLE);
  const [choice, setChoice] = useState<Choice>('auto');
  const [options, setOptions] = useState<BeautifyOptions>({
    indent: '2',
    printWidth: 80,
    singleQuote: true,
    semi: true,
  });
  const [state, setState] = useState<State>({ kind: 'idle' });

  const language = choice === 'auto' ? guessLanguage(input) : choice;

  useEffect(() => {
    if (!input.trim() || !language) {
      setState({ kind: 'idle' });
      return;
    }
    let cancelled = false;
    setState((s) => (s.kind === 'done' ? s : { kind: 'busy' }));
    const timer = setTimeout(() => {
      beautify(input, language, options)
        .then((output) => {
          if (!cancelled) setState({ kind: 'done', output, language });
        })
        .catch((error: unknown) => {
          if (cancelled) return;
          setState(
            error instanceof BeautifyError
              ? {
                  kind: 'error',
                  message: error.message,
                  line: error.line,
                  column: error.column,
                }
              : {
                  kind: 'error',
                  message:
                    'Não consegui carregar o formatador. Confira a conexão e recarregue a página.',
                },
          );
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [input, language, options]);

  const output = state.kind === 'done' ? state.output : '';
  const set = (patch: Partial<BeautifyOptions>) =>
    setOptions((o) => ({ ...o, ...patch }));
  const isScript = language === 'javascript' || language === 'typescript';

  return (
    <div className="flex flex-col gap-4">
      <Panel title="Opções">
        <div className="flex flex-wrap items-end gap-4">
          <Field label="Linguagem" htmlFor={`${id}-lang`} className="min-w-52">
            <select
              id={`${id}-lang`}
              className="input"
              value={choice}
              onChange={(e) => setChoice(e.target.value as Choice)}
            >
              <option value="auto">
                Detectar
                {choice === 'auto' && language
                  ? ` (${LANGUAGES.find((l) => l.value === language)?.label})`
                  : ''}
              </option>
              {LANGUAGES.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Indentação" htmlFor={`${id}-ind`} className="min-w-36">
            <select
              id={`${id}-ind`}
              className="input"
              value={options.indent}
              onChange={(e) =>
                set({ indent: e.target.value as BeautifyOptions['indent'] })
              }
            >
              <option value="2">2 espaços</option>
              <option value="4">4 espaços</option>
              <option value="tab">Tab</option>
            </select>
          </Field>
          {language !== 'xml' && language !== 'sql' && (
            <Field
              label="Largura da linha"
              htmlFor={`${id}-w`}
              className="min-w-36"
            >
              <select
                id={`${id}-w`}
                className="input"
                value={options.printWidth}
                onChange={(e) => set({ printWidth: Number(e.target.value) })}
              >
                {[60, 80, 100, 120].map((w) => (
                  <option key={w} value={w}>
                    {w} colunas
                  </option>
                ))}
              </select>
            </Field>
          )}
          {isScript && (
            <div className="flex flex-col gap-2 pb-1">
              <Check
                label="Aspas simples"
                checked={options.singleQuote}
                onChange={(singleQuote) => set({ singleQuote })}
              />
              <Check
                label="Ponto e vírgula"
                checked={options.semi}
                onChange={(semi) => set({ semi })}
              />
            </div>
          )}
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title="Código"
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
          <Field label="Cole o código" htmlFor={`${id}-in`}>
            <textarea
              id={`${id}-in`}
              className="input min-h-[28rem] font-mono text-sm"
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
              <CopyButton value={output} />
              <button
                type="button"
                className="btn btn-ghost !min-h-9 !px-3 text-sm"
                disabled={!output}
                onClick={() =>
                  state.kind === 'done' &&
                  downloadText(output, `codigo.${EXT[state.language]}`)
                }
              >
                Baixar
              </button>
            </>
          }
        >
          <div
            aria-live="polite"
            aria-busy={state.kind === 'busy'}
            className="flex flex-col gap-3"
          >
            {state.kind === 'busy' && (
              <Notice tone="info">Carregando o formatador…</Notice>
            )}
            {state.kind === 'error' && (
              <Notice
                tone="error"
                title={
                  state.line
                    ? `Erro na linha ${state.line}, coluna ${state.column ?? 1}`
                    : 'Erro de sintaxe'
                }
              >
                <p className="break-words">{state.message}</p>
                {state.line && (
                  <pre className="mt-2 overflow-x-auto font-mono text-xs text-muted">
                    {codeFrame(input, state.line, state.column ?? 1)}
                  </pre>
                )}
              </Notice>
            )}
            <label htmlFor={`${id}-out`} className="sr-only">
              Código formatado
            </label>
            <textarea
              id={`${id}-out`}
              className="input min-h-[28rem] font-mono text-sm"
              readOnly
              spellCheck={false}
              value={output}
            />
          </div>
        </Panel>
      </div>
    </div>
  );
}
