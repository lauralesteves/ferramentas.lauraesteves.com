import { useDeferredValue, useId, useMemo, useState } from 'react';
import { CopyButton, Field, Panel, Segmented } from '../../../components/ui';
import { downloadText } from '../../../lib/download';
import { formatBytes } from '../../../lib/format';
import { codeFrame } from '../_shared/a-json';
import { Notice } from '../_shared/a-ui';
import { formatXml, validateXml } from '../_shared/a-xml';

const EXAMPLE =
  '<?xml version="1.0" encoding="UTF-8"?><catalogo atualizado="2024-12-06"><!-- Produtos da loja --><produto id="1" categoria="cafe"><nome>Café especial</nome><peso unidade="g">250</peso><preco moeda="BRL">39.90</preco></produto><produto id="2" categoria="cha"><nome>Chá verde</nome><peso unidade="g">100</peso><preco moeda="BRL">18.50</preco><descricao><![CDATA[Folhas <inteiras> & selecionadas]]></descricao></produto></catalogo>';

type Indent = '2' | '4' | 'tab' | 'min';

export default function FormatadorDeXml() {
  const id = useId();
  const [input, setInput] = useState(EXAMPLE);
  const [indent, setIndent] = useState<Indent>('2');
  const deferred = useDeferredValue(input);

  const result = useMemo(() => {
    if (!deferred.trim()) return { output: '' };
    const error = validateXml(deferred);
    if (error) return { output: '', error };
    return {
      output: formatXml(deferred, {
        indent: indent === 'tab' ? '\t' : ' '.repeat(indent === '4' ? 4 : 2),
        minify: indent === 'min',
      }),
    };
  }, [deferred, indent]);

  const size = (s: string) => formatBytes(new TextEncoder().encode(s).length);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel
        title="XML"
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
        <Field label="Cole o XML" htmlFor={`${id}-in`}>
          <textarea
            id={`${id}-in`}
            className="input min-h-96 font-mono text-sm"
            spellCheck={false}
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
        </Field>
        <div className="mt-3">
          <Segmented
            label="Indentação"
            value={indent}
            options={[
              { value: '2', label: '2 espaços' },
              { value: '4', label: '4 espaços' },
              { value: 'tab', label: 'Tab' },
              { value: 'min', label: 'Minificado' },
            ]}
            onChange={setIndent}
          />
        </div>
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
                downloadText(result.output, 'formatado.xml', 'application/xml')
              }
            >
              Baixar
            </button>
          </>
        }
      >
        <div aria-live="polite" className="flex flex-col gap-3">
          {!deferred.trim() ? (
            <Notice tone="info">Cole um XML para validar e formatar.</Notice>
          ) : result.error ? (
            <Notice
              tone="error"
              title={
                result.error.line
                  ? `XML inválido na linha ${result.error.line}, coluna ${result.error.column}`
                  : 'XML inválido'
              }
            >
              <p className="break-words">{result.error.message}</p>
              {result.error.line && (
                <pre className="mt-2 overflow-x-auto font-mono text-xs text-muted">
                  {codeFrame(
                    deferred,
                    result.error.line,
                    result.error.column ?? 1,
                  )}
                </pre>
              )}
            </Notice>
          ) : (
            <Notice tone="ok" title="XML bem formado">
              {size(deferred)} na entrada, {size(result.output)} no resultado.
              Atributos ficam na ordem e com as aspas originais.
            </Notice>
          )}
          <label htmlFor={`${id}-out`} className="sr-only">
            XML formatado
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
  );
}
