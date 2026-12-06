import { useId, useMemo, useState } from 'react';
import { CopyButton, Field, FileDrop, Panel } from '../../../components/ui';
import { downloadText } from '../../../lib/download';
import { Check, ErrorBox, SizeStats, WarningBox } from '../_shared/b-ui';
import { type CssMinifyOptions, defaultOptions, minifyCss } from './lib';

const EXAMPLE = `/*! Tema do site, licença MIT */
:root {
  --cor-principal: #00f0f9;
}

/* Botões */
.botao {
  display: inline-flex;
  padding: 0px 16px 0px 16px;
  color: #ffffff;
  background-color: #a955ff;
  border-radius: 10px;
}

.botao:hover {
  opacity: 0.88;
}

.botao {
  font-weight: bold;
}

@media (min-width: 768px) {
  .botao { padding: 0px 24px; }
}`;

export default function MinificadorDeCss() {
  const id = useId();
  const [input, setInput] = useState(EXAMPLE);
  const [options, setOptions] = useState<CssMinifyOptions>(defaultOptions);
  const result = useMemo(() => minifyCss(input, options), [input, options]);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="flex flex-col gap-4">
        <Panel title="CSS original">
          <div className="flex flex-col gap-3">
            <Field label="Cole o CSS" htmlFor={`${id}-in`}>
              <textarea
                id={`${id}-in`}
                className="input min-h-80 font-mono text-sm"
                spellCheck={false}
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
            </Field>
            <FileDrop
              accept=".css,text/css"
              label="Ou solte um arquivo .css"
              onFiles={async ([file]) => setInput(await file.text())}
            />
          </div>
        </Panel>
        <Panel title="Opções">
          <div className="grid gap-2 sm:grid-cols-2">
            <Check
              label="Reestruturar"
              hint="Junta seletores e propriedades repetidas. Mais economia."
              checked={options.restructure}
              onChange={(v) => setOptions((o) => ({ ...o, restructure: v }))}
            />
            <Check
              label="Manter comentários de licença"
              hint="Os que começam com /*!"
              checked={options.keepLicense}
              onChange={(v) => setOptions((o) => ({ ...o, keepLicense: v }))}
            />
          </div>
        </Panel>
      </div>

      <Panel
        title="CSS minificado"
        actions={
          <>
            <CopyButton value={result.css} />
            <button
              type="button"
              className="btn btn-primary !min-h-9 text-sm"
              disabled={!result.css}
              onClick={() =>
                downloadText(result.css, 'estilos.min.css', 'text/css')
              }
            >
              Baixar
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <div aria-live="polite" className="flex flex-col gap-2">
            {result.error && <ErrorBox>{result.error}</ErrorBox>}
            {result.problems.length > 0 && (
              <WarningBox>
                <p className="font-semibold">
                  O CSS tem trechos inválidos que podem ser descartados:
                </p>
                <ul className="mt-1 list-disc pl-5">
                  {result.problems.slice(0, 5).map((p) => (
                    <li key={`${p.line}:${p.column}:${p.message}`}>
                      {p.line ? `Linha ${p.line}, coluna ${p.column}: ` : ''}
                      {p.message}
                    </li>
                  ))}
                </ul>
              </WarningBox>
            )}
          </div>
          <SizeStats before={input} after={result.css} />
          <label htmlFor={`${id}-out`} className="sr-only">
            CSS minificado
          </label>
          <textarea
            id={`${id}-out`}
            className="input min-h-80 font-mono text-sm break-all"
            readOnly
            spellCheck={false}
            value={result.css}
          />
        </div>
      </Panel>
    </div>
  );
}
