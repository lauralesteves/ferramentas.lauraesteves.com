import { useId, useState } from 'react';
import { CopyButton, Field, Panel, Segmented } from '../../../components/ui';
import { slugify, slugifyLines } from './lib';

type Mode = 'um' | 'lista';
type Sep = '-' | '_' | '.';

export default function GeradorDeSlug() {
  const id = useId();
  const [mode, setMode] = useState<Mode>('um');
  const [text, setText] = useState('Como fazer pão de queijo em casa');
  const [separator, setSeparator] = useState<Sep>('-');
  const [lowercase, setLowercase] = useState(true);
  const [removeStopwords, setRemoveStopwords] = useState(false);
  const [unique, setUnique] = useState(true);
  const [maxLength, setMaxLength] = useState(0);

  const options = { separator, lowercase, removeStopwords, maxLength };
  const single = slugify(text, options);
  const list = mode === 'lista' ? slugifyLines(text, options, unique) : [];
  const output = mode === 'um' ? single : list.join('\n');
  const sourceLines = text.split(/\r?\n/).filter((l) => l.trim() !== '');

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Texto">
        <div className="flex flex-col gap-4">
          <Segmented
            label="Modo"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'um', label: 'Um título' },
              { value: 'lista', label: 'Lista (um por linha)' },
            ]}
          />
          <Field
            label={mode === 'um' ? 'Título' : 'Títulos, um por linha'}
            htmlFor={`${id}-in`}
          >
            {mode === 'um' ? (
              <input
                id={`${id}-in`}
                className="input"
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            ) : (
              <textarea
                id={`${id}-in`}
                className="input min-h-64"
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            )}
          </Field>
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">Separador</span>
            <Segmented
              label="Separador"
              value={separator}
              onChange={setSeparator}
              options={[
                { value: '-', label: 'hífen (-)' },
                { value: '_', label: 'sublinhado (_)' },
                { value: '.', label: 'ponto (.)' },
              ]}
            />
          </div>
          <Field
            label="Tamanho máximo"
            htmlFor={`${id}-max`}
            hint="0 = sem limite. O corte acontece no fim de uma palavra."
          >
            <input
              id={`${id}-max`}
              className="input"
              type="number"
              min={0}
              value={maxLength}
              onChange={(e) =>
                setMaxLength(Math.max(0, Number(e.target.value) || 0))
              }
            />
          </Field>
          <div className="grid gap-2">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={lowercase}
                onChange={(e) => setLowercase(e.target.checked)}
              />
              Tudo minúsculo
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={removeStopwords}
                onChange={(e) => setRemoveStopwords(e.target.checked)}
              />
              Tirar palavras curtas (de, da, o, para…)
            </label>
            {mode === 'lista' && (
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={unique}
                  onChange={(e) => setUnique(e.target.checked)}
                />
                Evitar slugs repetidos (-2, -3…)
              </label>
            )}
          </div>
        </div>
      </Panel>

      <Panel title="Slug" actions={<CopyButton value={output} />}>
        <div aria-live="polite">
          {mode === 'um' ? (
            <>
              <p className="rounded-xl border border-line bg-bg p-4 font-mono text-lg break-all text-cyan">
                {single || <span className="text-muted">—</span>}
              </p>
              <p className="mt-2 text-sm text-muted">
                {single.length} caracteres · exemplo:{' '}
                <span className="font-mono break-all">
                  https://seusite.com.br/{single || '…'}
                </span>
              </p>
            </>
          ) : list.length === 0 ? (
            <p className="text-muted">Cole uma lista de títulos.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Títulos e slugs gerados</caption>
              <thead className="text-muted">
                <tr>
                  <th scope="col" className="py-1 pr-2 font-medium">
                    Título
                  </th>
                  <th scope="col" className="py-1 font-medium">
                    Slug
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.map((slug, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: linhas podem se repetir
                  <tr key={i} className="border-t border-line align-top">
                    <td className="py-1.5 pr-2 break-words">
                      {sourceLines[i]}
                    </td>
                    <td className="py-1.5 font-mono break-all text-cyan">
                      {slug}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Panel>
    </div>
  );
}
