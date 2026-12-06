import { useEffect, useId, useState } from 'react';
import { CopyButton, Field, FileDrop, Panel } from '../../../components/ui';
import { downloadText } from '../../../lib/download';
import { Check, ErrorBox, SizeStats } from '../_shared/b-ui';
import {
  defaultOptions,
  type JsMinifyOptions,
  type JsMinifyResult,
  minifyJs,
} from './lib';

const EXAMPLE = `/*! Utilitários do site, licença MIT */

// Formata um valor em reais
function formatarPreco(valorEmCentavos) {
  const valor = valorEmCentavos / 100;
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

const carrinho = [
  { produto: 'Café', precoEmCentavos: 2490, quantidade: 2 },
  { produto: 'Pão de queijo', precoEmCentavos: 1850, quantidade: 1 },
];

const totalEmCentavos = carrinho.reduce(
  (soma, item) => soma + item.precoEmCentavos * item.quantidade,
  0,
);

console.log('Total:', formatarPreco(totalEmCentavos));
`;

const OPTIONS: { key: keyof JsMinifyOptions; label: string; hint?: string }[] =
  [
    {
      key: 'compress',
      label: 'Comprimir',
      hint: 'Simplifica expressões e remove código morto.',
    },
    {
      key: 'mangle',
      label: 'Encurtar nomes',
      hint: 'Renomeia variáveis locais.',
    },
    {
      key: 'module',
      label: 'Módulo ES',
      hint: 'Para código com import/export.',
    },
    {
      key: 'keepLicense',
      label: 'Manter comentários de licença',
      hint: '/*! … */ e @license.',
    },
    { key: 'dropConsole', label: 'Remover console e debugger' },
  ];

export default function MinificadorDeJavascript() {
  const id = useId();
  const [input, setInput] = useState(EXAMPLE);
  const [options, setOptions] = useState<JsMinifyOptions>(defaultOptions);
  const [result, setResult] = useState<JsMinifyResult>({ code: '' });
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    let active = true;
    setBusy(true);
    const timer = setTimeout(async () => {
      const r = await minifyJs(input, options);
      if (active) {
        setResult(r);
        setBusy(false);
      }
    }, 350);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [input, options]);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="flex flex-col gap-4">
        <Panel title="JavaScript original">
          <div className="flex flex-col gap-3">
            <Field label="Cole o JavaScript" htmlFor={`${id}-in`}>
              <textarea
                id={`${id}-in`}
                className="input min-h-80 font-mono text-sm"
                spellCheck={false}
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
            </Field>
            <FileDrop
              accept=".js,.mjs,.cjs,text/javascript"
              label="Ou solte um arquivo .js"
              onFiles={async ([file]) => {
                setInput(await file.text());
                if (file.name.endsWith('.mjs')) {
                  setOptions((o) => ({ ...o, module: true }));
                }
              }}
            />
          </div>
        </Panel>
        <Panel title="Opções">
          <div className="grid gap-2 sm:grid-cols-2">
            {OPTIONS.map((o) => (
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
        </Panel>
      </div>

      <Panel
        title="JavaScript minificado"
        actions={
          <>
            <CopyButton value={result.code} />
            <button
              type="button"
              className="btn btn-primary !min-h-9 text-sm"
              disabled={!result.code}
              onClick={() =>
                downloadText(result.code, 'script.min.js', 'text/javascript')
              }
            >
              Baixar
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-xs text-muted" aria-live="polite">
            {busy ? 'Minificando…' : 'Pronto.'}
          </p>
          {result.error && (
            <ErrorBox>
              {result.error.line
                ? `Linha ${result.error.line}, coluna ${result.error.column}: `
                : ''}
              {result.error.message}
            </ErrorBox>
          )}
          {!result.error && <SizeStats before={input} after={result.code} />}
          <label htmlFor={`${id}-out`} className="sr-only">
            JavaScript minificado
          </label>
          <textarea
            id={`${id}-out`}
            className="input min-h-80 font-mono text-sm break-all"
            readOnly
            spellCheck={false}
            value={result.code}
          />
        </div>
      </Panel>
    </div>
  );
}
