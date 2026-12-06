import { useId, useMemo, useState } from 'react';
import { CopyButton, Field, Panel, Segmented } from '../../../components/ui';
import { Check, Notice } from '../_shared/a-ui';
import { decodeUrl, encodeUrl, parseUrl, type UrlScope } from './lib';

type Mode = 'encode' | 'decode';

export default function CodificadorDeUrl() {
  const id = useId();
  const [mode, setMode] = useState<Mode>('encode');
  const [scope, setScope] = useState<UrlScope>('componente');
  const [plus, setPlus] = useState(false);
  const [input, setInput] = useState('busca=pão de queijo & café');
  const [address, setAddress] = useState(
    'https://exemplo.com.br/busca?q=p%C3%A3o+de+queijo&cidade=S%C3%A3o%20Paulo&utm_source=newsletter#resultados',
  );

  const result = useMemo(() => {
    if (!input) return { output: '' };
    try {
      return {
        output:
          mode === 'encode'
            ? encodeUrl(input, scope, plus)
            : decodeUrl(input, plus),
      };
    } catch (error) {
      return { output: '', error: (error as Error).message };
    }
  }, [input, mode, scope, plus]);

  const parts = parseUrl(address);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented
          label="Operação"
          value={mode}
          options={[
            { value: 'encode', label: 'Codificar' },
            { value: 'decode', label: 'Decodificar' },
          ]}
          onChange={setMode}
        />
        {mode === 'encode' && (
          <Segmented
            label="O que codificar"
            value={scope}
            options={[
              { value: 'componente', label: 'Parâmetro / trecho' },
              { value: 'url', label: 'URL inteira' },
            ]}
            onChange={setScope}
          />
        )}
        <Check
          label={
            mode === 'encode'
              ? 'Espaço como + (formulários)'
              : 'Tratar + como espaço'
          }
          checked={plus}
          onChange={setPlus}
        />
      </div>
      <p className="text-xs text-muted">
        {mode === 'encode' && scope === 'url'
          ? 'URL inteira (encodeURI): mantém : / ? & = # e codifica espaços e acentos.'
          : mode === 'encode'
            ? 'Parâmetro (encodeURIComponent): codifica tudo que tem significado especial na URL, inclusive / ? & =.'
            : 'Converte sequências %XX de volta em texto UTF-8.'}
      </p>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Entrada">
          <Field label="Texto" htmlFor={`${id}-in`}>
            <textarea
              id={`${id}-in`}
              className="input min-h-48 font-mono text-sm"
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
                onClick={() => {
                  setMode(mode === 'encode' ? 'decode' : 'encode');
                  setInput(result.output);
                }}
              >
                Inverter
              </button>
            </>
          }
        >
          <div aria-live="polite" className="flex flex-col gap-3">
            {result.error && <Notice tone="error">{result.error}</Notice>}
            <label htmlFor={`${id}-out`} className="sr-only">
              Resultado
            </label>
            <textarea
              id={`${id}-out`}
              className="input min-h-48 font-mono text-sm"
              readOnly
              value={result.output}
            />
          </div>
        </Panel>
      </div>

      <Panel title="Desmontar uma URL">
        <Field label="URL completa" htmlFor={`${id}-url`}>
          <input
            id={`${id}-url`}
            className="input font-mono text-sm"
            value={address}
            spellCheck={false}
            onChange={(e) => setAddress(e.target.value)}
          />
        </Field>
        <div aria-live="polite" className="mt-3">
          {address.trim() === '' ? null : parts ? (
            <div className="flex flex-col gap-3">
              <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
                {(
                  [
                    ['Protocolo', parts.protocol],
                    ['Usuário', parts.username],
                    ['Host', parts.host],
                    ['Porta', parts.port],
                    ['Caminho', parts.pathname],
                    ['Âncora (#)', parts.hash],
                  ] as const
                )
                  .filter(([, v]) => v)
                  .map(([k, v]) => (
                    <div key={k} className="contents">
                      <dt className="text-muted">{k}</dt>
                      <dd className="m-0 break-all font-mono">{v}</dd>
                    </div>
                  ))}
              </dl>
              {parts.params.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-sm">
                    <caption className="mb-2 text-left font-medium">
                      Parâmetros ({parts.params.length}), já decodificados
                    </caption>
                    <thead>
                      <tr className="text-left text-muted">
                        <th className="border-b border-line py-1 pr-4 font-medium">
                          Nome
                        </th>
                        <th className="border-b border-line py-1 font-medium">
                          Valor
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {parts.params.map(([k, v], i) => (
                        // biome-ignore lint/suspicious/noArrayIndexKey: parâmetros podem repetir
                        <tr key={i}>
                          <td className="border-b border-line py-1 pr-4 font-mono text-cyan">
                            {k}
                          </td>
                          <td className="break-all border-b border-line py-1 font-mono">
                            {v}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : (
            <Notice tone="error">Não consegui interpretar essa URL.</Notice>
          )}
        </div>
      </Panel>
    </div>
  );
}
