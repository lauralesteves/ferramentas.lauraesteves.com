import { useDeferredValue, useId, useState } from 'react';
import {
  CopyButton,
  Field,
  Panel,
  Stat,
  StatGrid,
} from '../../../components/ui';
import { downloadText } from '../../../lib/download';
import { formatNumber } from '../../../lib/format';
import { dedupe, type SortOrder } from './lib';

export default function RemoverLinhasDuplicadas() {
  const id = useId();
  const [text, setText] = useState('');
  const [ignoreCase, setIgnoreCase] = useState(false);
  const [ignoreAccents, setIgnoreAccents] = useState(false);
  const [trim, setTrim] = useState(true);
  const [removeEmpty, setRemoveEmpty] = useState(true);
  const [keepLast, setKeepLast] = useState(false);
  const [sort, setSort] = useState<SortOrder>('original');
  const deferred = useDeferredValue(text);

  const result = dedupe(deferred, {
    ignoreCase,
    ignoreAccents,
    trim,
    removeEmpty,
    keep: keepLast ? 'last' : 'first',
    sort,
  });
  const output = result.lines.join('\n');

  const checkbox = (
    label: string,
    checked: boolean,
    set: (v: boolean) => void,
  ) => (
    <label className="flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => set(e.target.checked)}
      />
      {label}
    </label>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Lista original">
          <Field label="Uma linha por item" htmlFor={`${id}-in`}>
            <textarea
              id={`${id}-in`}
              className="input min-h-80 font-mono text-sm"
              spellCheck={false}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </Field>
        </Panel>
        <Panel
          title="Sem duplicadas"
          actions={
            <>
              <CopyButton value={output} />
              <button
                type="button"
                className="btn btn-ghost !min-h-9 !px-3 text-sm"
                disabled={output === ''}
                onClick={() => downloadText(output, 'lista-sem-duplicadas.txt')}
              >
                Baixar .txt
              </button>
            </>
          }
        >
          <Field label="Resultado" htmlFor={`${id}-out`}>
            <textarea
              id={`${id}-out`}
              className="input min-h-80 font-mono text-sm"
              readOnly
              value={output}
            />
          </Field>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Opções">
          <div className="grid gap-2 sm:grid-cols-2">
            {checkbox(
              'Ignorar maiúsculas/minúsculas',
              ignoreCase,
              setIgnoreCase,
            )}
            {checkbox('Ignorar acentos', ignoreAccents, setIgnoreAccents)}
            {checkbox('Tirar espaços das pontas', trim, setTrim)}
            {checkbox('Remover linhas vazias', removeEmpty, setRemoveEmpty)}
            {checkbox('Manter a última ocorrência', keepLast, setKeepLast)}
          </div>
          <Field label="Ordem" htmlFor={`${id}-sort`} className="mt-4">
            <select
              id={`${id}-sort`}
              className="input"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortOrder)}
            >
              <option value="original">Ordem original</option>
              <option value="asc">Alfabética (A → Z)</option>
              <option value="desc">Alfabética (Z → A)</option>
              <option value="length">Por tamanho</option>
            </select>
          </Field>
        </Panel>

        <Panel title="Resumo">
          <div aria-live="polite">
            <StatGrid>
              <Stat label="Linhas" value={formatNumber(result.total)} />
              <Stat
                label="Ficaram"
                value={formatNumber(result.lines.length)}
                highlight
              />
              <Stat label="Removidas" value={formatNumber(result.removed)} />
            </StatGrid>
          </div>
          {result.duplicates.length > 0 && (
            <div className="mt-4">
              <p className="mb-2 text-sm font-medium">Mais repetidas</p>
              <ul className="max-h-48 overflow-auto text-sm">
                {result.duplicates.slice(0, 50).map((d) => (
                  <li
                    key={d.line}
                    className="flex justify-between gap-2 border-t border-line py-1"
                  >
                    <span className="truncate font-mono">{d.line}</span>
                    <span className="shrink-0 text-muted">{d.count}×</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
