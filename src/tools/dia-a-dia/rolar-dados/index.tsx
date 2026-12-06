import { useId, useRef, useState } from 'react';
import { Field, Panel } from '../../../components/ui';
import { secureRandomInt } from '../_shared/a-random';
import { formatTerms, parseNotation, type Roll, range, roll } from './lib';

const DICE = [4, 6, 8, 10, 12, 20, 100];
const HISTORY_SIZE = 30;

interface Entry extends Roll {
  id: number;
  min: number;
  max: number;
}

function Dice({ entry }: { entry: Entry }) {
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      {entry.terms.map((t, ti) => {
        const key = `${entry.id}-${ti}`;
        const sign = t.term.sign === -1 ? '−' : ti > 0 ? '+' : '';
        if (t.term.kind === 'const')
          return (
            <span key={key} className="font-mono text-muted">
              {sign} {t.term.value}
            </span>
          );
        return (
          <span key={key} className="flex flex-wrap items-center gap-1">
            {sign && <span className="font-mono text-muted">{sign}</span>}
            {t.rolls.map((value, i) => {
              const dropped = t.dropped.includes(i);
              const sides = t.term.kind === 'dice' ? t.term.sides : 0;
              const crit = value === sides;
              const fail = value === 1;
              return (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: a ordem dos dados é fixa
                  key={i}
                  title={`d${sides}${dropped ? ' (descartado)' : ''}`}
                  className={`inline-flex min-w-8 items-center justify-center rounded-md border px-1.5 py-0.5 font-mono text-sm tabular-nums ${
                    dropped
                      ? 'border-line text-muted line-through opacity-60'
                      : crit
                        ? 'border-green/60 text-green'
                        : fail
                          ? 'border-danger/60 text-danger'
                          : 'border-line text-text'
                  }`}
                >
                  {value}
                </span>
              );
            })}
          </span>
        );
      })}
    </span>
  );
}

export default function RolarDados() {
  const id = useId();
  const [notation, setNotation] = useState('2d6+3');
  const [count, setCount] = useState('1');
  const [modifier, setModifier] = useState('0');
  const [history, setHistory] = useState<Entry[]>([]);
  const [error, setError] = useState('');
  const nextId = useRef(1);

  const run = (text: string) => {
    const parsed = parseNotation(text);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    setError('');
    const label = formatTerms(parsed.terms);
    const result = roll(parsed.terms, secureRandomInt, label);
    const { min, max } = range(parsed.terms);
    setHistory((h) =>
      [{ ...result, id: nextId.current++, min, max }, ...h].slice(
        0,
        HISTORY_SIZE,
      ),
    );
  };

  const quick = (sides: number) => {
    const n = Math.min(100, Math.max(1, Math.trunc(Number(count)) || 1));
    const mod = Math.trunc(Number(modifier.replace('−', '-'))) || 0;
    const text = `${n}d${sides}${mod > 0 ? `+${mod}` : mod < 0 ? mod : ''}`;
    setNotation(text);
    run(text);
  };

  const latest = history[0];
  const historyTotal = history.reduce((a, e) => a + e.total, 0);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="flex flex-col gap-4">
        <Panel title="Dados rápidos">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Quantidade" htmlFor={`${id}-count`}>
              <input
                id={`${id}-count`}
                className="input"
                inputMode="numeric"
                value={count}
                onChange={(e) => setCount(e.target.value)}
              />
            </Field>
            <Field label="Modificador" htmlFor={`${id}-mod`}>
              <input
                id={`${id}-mod`}
                className="input"
                inputMode="numeric"
                value={modifier}
                onChange={(e) => setModifier(e.target.value)}
              />
            </Field>
          </div>
          <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-7">
            {DICE.map((sides) => (
              <button
                key={sides}
                type="button"
                className="btn btn-ghost !px-2 font-mono"
                onClick={() => quick(sides)}
              >
                d{sides}
              </button>
            ))}
          </div>
        </Panel>

        <Panel title="Notação livre">
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              run(notation);
            }}
          >
            <Field
              label="Rolagem"
              htmlFor={`${id}-notation`}
              hint="Exemplos: d20, 3d8+2, 1d20+1d4−1, 4d6kh3 (mantém os 3 maiores), 2d20kl1 (desvantagem), d% (d100)."
            >
              <div className="flex gap-2">
                <input
                  id={`${id}-notation`}
                  className="input font-mono"
                  value={notation}
                  autoComplete="off"
                  spellCheck={false}
                  aria-invalid={error !== ''}
                  aria-describedby={error ? `${id}-err` : undefined}
                  onChange={(e) => setNotation(e.target.value)}
                />
                <button type="submit" className="btn btn-primary">
                  Rolar
                </button>
              </div>
            </Field>
            {error && (
              <p id={`${id}-err`} className="text-sm text-danger" role="alert">
                {error}
              </p>
            )}
          </form>
          <p className="mt-3 text-xs text-muted">
            Sorteio com <code>crypto.getRandomValues</code>, o gerador
            criptográfico do navegador, sem viés.
          </p>
        </Panel>
      </div>

      <div className="flex flex-col gap-4">
        <Panel title="Resultado">
          <div aria-live="polite" aria-atomic="true">
            {latest ? (
              <div className="flex flex-col items-center gap-3 py-2 text-center">
                <p className="font-mono text-sm text-muted">
                  {latest.notation}
                </p>
                <p className="gradient-text font-title text-6xl font-bold tabular-nums">
                  {latest.total}
                </p>
                <Dice entry={latest} />
                <p className="text-xs text-muted">
                  Faixa possível: {latest.min} a {latest.max}
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted">
                Escolha um dado ou digite uma rolagem.
              </p>
            )}
          </div>
        </Panel>

        <Panel
          title="Histórico"
          actions={
            history.length > 0 && (
              <button
                type="button"
                className="btn btn-ghost !min-h-9 !px-3 text-sm"
                onClick={() => setHistory([])}
              >
                Limpar
              </button>
            )
          }
        >
          {history.length === 0 ? (
            <p className="text-sm text-muted">Nenhuma rolagem ainda.</p>
          ) : (
            <>
              <p className="mb-2 text-xs text-muted">
                {history.length} rolagens, soma {historyTotal}, média{' '}
                {(historyTotal / history.length).toLocaleString('pt-BR', {
                  maximumFractionDigits: 2,
                })}
                . Guarda as últimas {HISTORY_SIZE}.
              </p>
              <ol className="max-h-80 divide-y divide-line overflow-auto">
                {history.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex items-center justify-between gap-3 py-2"
                  >
                    <span className="flex min-w-0 flex-col gap-1">
                      <span className="font-mono text-xs text-muted">
                        {entry.notation}
                      </span>
                      <Dice entry={entry} />
                    </span>
                    <span className="font-mono text-xl font-bold tabular-nums">
                      {entry.total}
                    </span>
                  </li>
                ))}
              </ol>
            </>
          )}
        </Panel>
      </div>
    </div>
  );
}
