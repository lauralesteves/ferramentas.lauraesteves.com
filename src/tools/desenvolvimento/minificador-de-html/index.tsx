import { useId, useMemo, useState } from 'react';
import { CopyButton, Field, FileDrop, Panel } from '../../../components/ui';
import { downloadText } from '../../../lib/download';
import { Check, SizeStats } from '../_shared/b-ui';
import { defaultOptions, type HtmlMinifyOptions, minifyHtml } from './lib';

const EXAMPLE = `<!DOCTYPE html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8">
    <title>Minha página</title>
    <!-- estilos principais -->
    <style type="text/css">
      body { font-family: sans-serif; }
    </style>
  </head>
  <body>
    <header class="topo">
      <h1>Olá,   mundo!</h1>
    </header>
    <p>
      Um parágrafo com <strong>negrito</strong> e <em>itálico</em>.
    </p>
    <pre>
  código   com   espaços
    </pre>
    <input type="checkbox" checked="checked">
    <script type="text/javascript">
      console.log('carregou');
    </script>
  </body>
</html>`;

const OPTION_LABELS: {
  key: keyof HtmlMinifyOptions;
  label: string;
  hint?: string;
}[] = [
  {
    key: 'removeComments',
    label: 'Remover comentários',
    hint: 'Comentários condicionais do IE são mantidos.',
  },
  { key: 'collapseWhitespace', label: 'Juntar espaços em branco' },
  {
    key: 'aggressiveWhitespace',
    label: 'Remover espaço entre tags inline',
    hint: 'Pode grudar palavras como <b>a</b> <i>b</i>.',
  },
  {
    key: 'collapseBooleanAttributes',
    label: 'Atributos booleanos curtos',
    hint: 'disabled="disabled" vira disabled.',
  },
  {
    key: 'removeRedundantAttributes',
    label: 'Remover atributos redundantes',
    hint: 'Como type="text/javascript".',
  },
  {
    key: 'removeAttributeQuotes',
    label: 'Tirar aspas dos atributos quando possível',
  },
];

export default function MinificadorDeHtml() {
  const id = useId();
  const [input, setInput] = useState(EXAMPLE);
  const [options, setOptions] = useState<HtmlMinifyOptions>(defaultOptions);
  const output = useMemo(() => minifyHtml(input, options), [input, options]);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="flex flex-col gap-4">
        <Panel title="HTML original">
          <div className="flex flex-col gap-3">
            <Field label="Cole o HTML" htmlFor={`${id}-in`}>
              <textarea
                id={`${id}-in`}
                className="input min-h-80 font-mono text-sm"
                spellCheck={false}
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
            </Field>
            <FileDrop
              accept=".html,.htm,text/html"
              label="Ou solte um arquivo .html"
              onFiles={async ([file]) => setInput(await file.text())}
            />
          </div>
        </Panel>
        <Panel title="Opções">
          <div className="grid gap-2 sm:grid-cols-2">
            {OPTION_LABELS.map((o) => (
              <Check
                key={o.key}
                label={o.label}
                hint={o.hint}
                checked={options[o.key]}
                onChange={(v) =>
                  setOptions((prev) => ({ ...prev, [o.key]: v }))
                }
              />
            ))}
          </div>
          <p className="mt-3 text-xs text-muted">
            O conteúdo de &lt;pre&gt;, &lt;textarea&gt;, &lt;script&gt; e
            &lt;style&gt; fica intocado.
          </p>
        </Panel>
      </div>

      <Panel
        title="HTML minificado"
        actions={
          <>
            <CopyButton value={output} />
            <button
              type="button"
              className="btn btn-primary !min-h-9 text-sm"
              disabled={!output}
              onClick={() =>
                downloadText(output, 'pagina.min.html', 'text/html')
              }
            >
              Baixar
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <SizeStats before={input} after={output} />
          <label htmlFor={`${id}-out`} className="sr-only">
            HTML minificado
          </label>
          <textarea
            id={`${id}-out`}
            className="input min-h-80 font-mono text-sm break-all"
            readOnly
            spellCheck={false}
            value={output}
          />
        </div>
      </Panel>
    </div>
  );
}
