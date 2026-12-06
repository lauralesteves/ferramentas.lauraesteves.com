import { useDeferredValue, useId, useState } from 'react';
import { CopyButton, Field, Panel } from '../../../components/ui';
import { CONVERSIONS } from './lib';

export default function MaiusculasEMinusculas() {
  const id = useId();
  const [text, setText] = useState('');
  const deferred = useDeferredValue(text);

  return (
    <div className="grid gap-4 lg:grid-cols-[2fr_3fr]">
      <Panel
        title="Texto original"
        actions={
          <button
            type="button"
            className="btn btn-ghost !min-h-9 !px-3 text-sm"
            disabled={text === ''}
            onClick={() => setText('')}
          >
            Limpar
          </button>
        }
        className="lg:sticky lg:top-20 lg:self-start"
      >
        <Field
          label="Cole ou digite o texto"
          htmlFor={`${id}-texto`}
          hint="Todas as conversões aparecem ao lado. Use “Aplicar” para continuar editando a partir de uma delas."
        >
          <textarea
            id={`${id}-texto`}
            className="input min-h-64"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="o senhor dos anéis e a sociedade do anel"
          />
        </Field>
      </Panel>

      <Panel title="Conversões">
        <ul className="grid gap-3 sm:grid-cols-2">
          {CONVERSIONS.map((conversion) => {
            const output = conversion.convert(deferred);
            return (
              <li
                key={conversion.id}
                className="flex flex-col gap-2 rounded-xl border border-line bg-bg p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold">{conversion.label}</h3>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      className="btn btn-ghost !min-h-9 !px-3 text-sm"
                      disabled={output === '' || output === text}
                      onClick={() => setText(output)}
                      aria-label={`Aplicar ${conversion.label} no texto original`}
                    >
                      Aplicar
                    </button>
                    <CopyButton value={output} />
                  </div>
                </div>
                <output
                  className="block max-h-40 min-h-10 overflow-auto font-mono text-sm break-words whitespace-pre-wrap text-text"
                  aria-label={conversion.label}
                >
                  {output || <span className="text-muted">—</span>}
                </output>
              </li>
            );
          })}
        </ul>
      </Panel>
    </div>
  );
}
