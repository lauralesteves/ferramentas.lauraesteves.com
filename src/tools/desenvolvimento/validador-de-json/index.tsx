import { useId, useMemo, useRef, useState } from 'react';
import { Field, Panel, Stat, StatGrid } from '../../../components/ui';
import { formatBytes, formatNumber } from '../../../lib/format';
import { codeFrame, parseJson } from '../_shared/a-json';
import { Notice } from '../_shared/a-ui';

const EXAMPLE = `{
  "produto": "Café especial",
  "preco": 39.9,
  "pesoGramas": 250,
  "tags": ["torra média", "moído"],
}`;

export default function ValidadorDeJson() {
  const id = useId();
  const area = useRef<HTMLTextAreaElement>(null);
  const [input, setInput] = useState(EXAMPLE);
  const result = useMemo(() => parseJson(input), [input]);
  const empty = input.trim() === '';

  const focusAt = (offset: number) => {
    const el = area.current;
    if (!el) return;
    el.focus();
    el.setSelectionRange(offset, Math.min(offset + 1, input.length));
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
      <Panel
        title="JSON"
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
        <Field
          label="Cole o JSON para validar"
          htmlFor={`${id}-in`}
          hint="A validação é estrita (RFC 8259): sem comentários, sem vírgula sobrando e só aspas duplas."
        >
          <textarea
            ref={area}
            id={`${id}-in`}
            className="input min-h-96 font-mono text-sm"
            spellCheck={false}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            aria-invalid={!empty && !result.ok}
          />
        </Field>
      </Panel>

      <Panel title="Resultado">
        <div aria-live="polite" className="flex flex-col gap-3">
          {empty ? (
            <Notice tone="info">Cole um JSON para validar.</Notice>
          ) : result.ok ? (
            <>
              <Notice tone="ok" title="JSON válido" />
              <StatGrid>
                <Stat label="Raiz" value={result.stats.rootType} />
                <Stat
                  label="Tamanho"
                  value={formatBytes(new TextEncoder().encode(input).length)}
                />
                <Stat
                  label="Profundidade"
                  value={formatNumber(result.stats.depth)}
                />
                <Stat label="Chaves" value={formatNumber(result.stats.keys)} />
                <Stat
                  label="Objetos"
                  value={formatNumber(result.stats.objects)}
                />
                <Stat
                  label="Listas"
                  value={formatNumber(result.stats.arrays)}
                />
              </StatGrid>
              {result.warnings.length > 0 && (
                <ul className="m-0 flex list-none flex-col gap-2 p-0">
                  {result.warnings.map((w) => (
                    <li key={w.offset}>
                      <Notice
                        tone="warn"
                        title={`Aviso na linha ${w.line}, coluna ${w.column}`}
                      >
                        {w.message}{' '}
                        <button
                          type="button"
                          className="link cursor-pointer"
                          onClick={() => focusAt(w.offset)}
                        >
                          Ir para o local
                        </button>
                      </Notice>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <>
              <Notice tone="error" title="JSON inválido">
                <p>{result.error.message}</p>
              </Notice>
              <StatGrid>
                <Stat label="Linha" value={result.error.line} highlight />
                <Stat label="Coluna" value={result.error.column} highlight />
              </StatGrid>
              <pre className="overflow-x-auto rounded-xl border border-line bg-bg p-3 font-mono text-xs text-muted">
                {codeFrame(input, result.error.line, result.error.column)}
              </pre>
              <button
                type="button"
                className="btn btn-ghost self-start"
                onClick={() => focusAt(result.error.offset)}
              >
                Ir para o erro
              </button>
            </>
          )}
        </div>
      </Panel>
    </div>
  );
}
