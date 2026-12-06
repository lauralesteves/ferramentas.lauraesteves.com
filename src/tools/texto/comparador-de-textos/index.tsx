import { useDeferredValue, useId, useMemo, useState } from 'react';
import { CopyButton, Field, Panel, Segmented } from '../../../components/ui';
import { formatNumber } from '../../../lib/format';
import {
  compareTexts,
  type Segment,
  type SideCell,
  sideBySide,
  stats,
  toUnified,
} from './lib';

type View = 'unificado' | 'lado';

const ROW_STYLE = {
  equal: '',
  delete: 'bg-danger/10',
  insert: 'bg-green/10',
} as const;
const MARK_STYLE = {
  equal: '',
  delete: 'bg-danger/35 text-text rounded-sm',
  insert: 'bg-green/35 text-text rounded-sm',
} as const;
const SIGN = { equal: ' ', delete: '−', insert: '+' } as const;

function LineText({
  text,
  segments,
  type,
}: {
  text: string;
  segments?: Segment[];
  type: keyof typeof ROW_STYLE;
}) {
  if (!segments) return <>{text || ' '}</>;
  return (
    <>
      {segments.map((s, i) =>
        s.changed ? (
          // biome-ignore lint/suspicious/noArrayIndexKey: segmentos são posicionais
          <mark key={i} className={MARK_STYLE[type]}>
            {s.text}
          </mark>
        ) : (
          // biome-ignore lint/suspicious/noArrayIndexKey: segmentos são posicionais
          <span key={i}>{s.text}</span>
        ),
      )}
    </>
  );
}

function Cell({ cell }: { cell: SideCell }) {
  if (!cell) return <td colSpan={2} className="bg-surface-2/40" />;
  return (
    <>
      <td className="w-10 px-2 text-right align-top text-muted select-none">
        {cell.number}
      </td>
      <td
        className={`px-2 align-top whitespace-pre-wrap break-words ${ROW_STYLE[cell.type]}`}
      >
        <span className="sr-only">
          {cell.type === 'delete'
            ? 'removida: '
            : cell.type === 'insert'
              ? 'adicionada: '
              : ''}
        </span>
        <LineText text={cell.text} segments={cell.segments} type={cell.type} />
      </td>
    </>
  );
}

export default function ComparadorDeTextos() {
  const id = useId();
  const [left, setLeft] = useState('');
  const [right, setRight] = useState('');
  const [view, setView] = useState<View>('unificado');
  const [ignoreCase, setIgnoreCase] = useState(false);
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false);
  const a = useDeferredValue(left);
  const b = useDeferredValue(right);

  const rows = useMemo(
    () => compareTexts(a, b, { ignoreCase, ignoreWhitespace }),
    [a, b, ignoreCase, ignoreWhitespace],
  );
  const s = stats(rows);
  const identical = s.added === 0 && s.removed === 0;
  const empty = a === '' && b === '';

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Texto original">
          <Field label="Versão antiga" htmlFor={`${id}-a`}>
            <textarea
              id={`${id}-a`}
              className="input min-h-56 font-mono text-sm"
              spellCheck={false}
              value={left}
              onChange={(e) => setLeft(e.target.value)}
            />
          </Field>
        </Panel>
        <Panel title="Texto alterado">
          <Field label="Versão nova" htmlFor={`${id}-b`}>
            <textarea
              id={`${id}-b`}
              className="input min-h-56 font-mono text-sm"
              spellCheck={false}
              value={right}
              onChange={(e) => setRight(e.target.value)}
            />
          </Field>
        </Panel>
      </div>

      <Panel
        title="Diferenças"
        actions={
          <>
            <button
              type="button"
              className="btn btn-ghost !min-h-9 !px-3 text-sm"
              onClick={() => {
                setLeft(right);
                setRight(left);
              }}
            >
              Trocar lados
            </button>
            <CopyButton
              value={empty ? '' : toUnified(rows)}
              label="Copiar diff"
            />
          </>
        }
      >
        <div className="mb-4 flex flex-wrap items-center gap-4">
          <Segmented
            label="Exibição"
            value={view}
            onChange={setView}
            options={[
              { value: 'unificado', label: 'Unificado' },
              { value: 'lado', label: 'Lado a lado' },
            ]}
          />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={ignoreCase}
              onChange={(e) => setIgnoreCase(e.target.checked)}
            />
            Ignorar maiúsculas
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={ignoreWhitespace}
              onChange={(e) => setIgnoreWhitespace(e.target.checked)}
            />
            Ignorar espaços
          </label>
        </div>

        <p aria-live="polite" className="mb-3 text-sm">
          {empty ? (
            <span className="text-muted">
              Cole os dois textos para comparar.
            </span>
          ) : identical ? (
            <span className="text-green">Os textos são iguais.</span>
          ) : (
            <>
              <span className="text-green">
                +{formatNumber(s.added)} adicionadas
              </span>
              {' · '}
              <span className="text-danger">
                −{formatNumber(s.removed)} removidas
              </span>
              {' · '}
              <span className="text-muted">
                {formatNumber(s.unchanged)} iguais
              </span>
            </>
          )}
        </p>

        {!empty && (
          <div className="overflow-x-auto rounded-xl border border-line bg-bg">
            <table className="w-full border-collapse font-mono text-sm">
              <caption className="sr-only">Comparação linha a linha</caption>
              {view === 'unificado' ? (
                <tbody>
                  {rows.map((r, i) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: linhas são posicionais
                    <tr key={i} className={ROW_STYLE[r.type]}>
                      <td className="w-10 px-2 text-right align-top text-muted select-none">
                        {r.type !== 'insert' ? r.left : ''}
                      </td>
                      <td className="w-10 px-2 text-right align-top text-muted select-none">
                        {r.type !== 'delete' ? r.right : ''}
                      </td>
                      <td
                        className={`w-6 text-center align-top select-none ${r.type === 'delete' ? 'text-danger' : r.type === 'insert' ? 'text-green' : 'text-muted'}`}
                      >
                        <span aria-hidden="true">{SIGN[r.type]}</span>
                        <span className="sr-only">
                          {r.type === 'delete'
                            ? 'removida'
                            : r.type === 'insert'
                              ? 'adicionada'
                              : ''}
                        </span>
                      </td>
                      <td className="px-2 align-top whitespace-pre-wrap break-words">
                        <LineText
                          text={r.text}
                          segments={r.type === 'equal' ? undefined : r.segments}
                          type={r.type}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              ) : (
                <tbody>
                  {sideBySide(rows).map(([l, r], i) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: linhas são posicionais
                    <tr key={i} className="border-b border-line/40">
                      <Cell cell={l} />
                      <Cell cell={r} />
                    </tr>
                  ))}
                </tbody>
              )}
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
