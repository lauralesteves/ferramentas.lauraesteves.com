import { useCallback, useEffect, useState } from 'react';
import { CopyButton, Panel } from '../../../components/ui';
import { formatClock } from '../_shared/a-tempo';
import { useTabTitle } from '../_shared/a-useTabTitle';
import {
  elapsed,
  initialState,
  isRunning,
  lap,
  lapRows,
  lapsToText,
  reset,
  type StopwatchState,
  toggle,
} from './lib';

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

const isActivatable = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  ['BUTTON', 'A', 'SUMMARY'].includes(target.tagName);

export default function Cronometro() {
  const [state, setState] = useState<StopwatchState>(initialState);
  const [now, setNow] = useState(() => performance.now());
  const running = isRunning(state);

  useEffect(() => {
    if (!running) return;
    let frame = 0;
    const tick = () => {
      setNow(performance.now());
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    // rAF para em abas ocultas; o intervalo mantém o título da aba em dia.
    const interval = setInterval(() => setNow(performance.now()), 500);
    return () => {
      cancelAnimationFrame(frame);
      clearInterval(interval);
    };
  }, [running]);

  const onToggle = useCallback(() => {
    const t = performance.now();
    setNow(t);
    setState((s) => toggle(s, t));
  }, []);
  const onLap = useCallback(() => {
    const t = performance.now();
    setNow(t);
    setState((s) => (isRunning(s) ? lap(s, t) : s));
  }, []);
  const onReset = useCallback(() => setState(reset()), []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (isTyping(event.target)) return;
      const key = event.key.toLowerCase();
      if (key === ' ' || event.code === 'Space') {
        if (isActivatable(event.target)) return;
        event.preventDefault();
        onToggle();
      } else if (key === 'l') {
        onLap();
      } else if (key === 'r') {
        onReset();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onToggle, onLap, onReset]);

  const total = elapsed(state, now);
  const display = formatClock(total);
  const rows = lapRows(state.laps);
  const currentSplit =
    total - (state.laps.length ? state.laps[state.laps.length - 1] : 0);

  useTabTitle(total > 0 ? `${display.split(',')[0]} · Cronômetro` : null);

  const last = rows[0];

  return (
    <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
      <Panel>
        <div className="flex flex-col items-center gap-6 py-6">
          <p
            role="timer"
            aria-label="Tempo decorrido"
            className="font-mono text-5xl font-bold tabular-nums text-text sm:text-7xl"
          >
            {display}
          </p>
          {state.laps.length > 0 && (
            <p className="font-mono text-lg tabular-nums text-muted">
              Volta {state.laps.length + 1}: {formatClock(currentSplit)}
            </p>
          )}
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              className="btn btn-primary min-w-32"
              onClick={onToggle}
              aria-keyshortcuts="Space"
            >
              {running ? 'Pausar' : total > 0 ? 'Continuar' : 'Iniciar'}
            </button>
            <button
              type="button"
              className="btn btn-ghost min-w-28"
              onClick={onLap}
              disabled={!running}
              aria-keyshortcuts="L"
            >
              Volta
            </button>
            <button
              type="button"
              className="btn btn-ghost min-w-28"
              onClick={onReset}
              disabled={total === 0}
              aria-keyshortcuts="R"
            >
              Zerar
            </button>
          </div>
          <p className="text-center text-xs text-muted">
            Atalhos: <kbd className="font-mono text-text">Espaço</kbd>{' '}
            inicia/pausa, <kbd className="font-mono text-text">L</kbd> marca
            volta, <kbd className="font-mono text-text">R</kbd> zera. O tempo
            aparece também no título da aba.
          </p>
        </div>
      </Panel>

      <Panel
        title={`Voltas${rows.length ? ` (${rows.length})` : ''}`}
        actions={
          rows.length > 0 && (
            <CopyButton value={lapsToText(rows, formatClock)} />
          )
        }
      >
        <p className="sr-only" aria-live="polite">
          {last ? `Volta ${last.number}: ${formatClock(last.split)}` : ''}
        </p>
        {rows.length === 0 ? (
          <p className="text-sm text-muted">
            Marque voltas com o botão Volta ou a tecla L enquanto o cronômetro
            corre.
          </p>
        ) : (
          <div className="max-h-96 overflow-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="py-2 font-medium">Volta</th>
                  <th className="py-2 text-right font-medium">Parcial</th>
                  <th className="py-2 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="font-mono tabular-nums">
                {rows.map((row) => (
                  <tr key={row.number} className="border-t border-line">
                    <td className="py-2 font-sans">
                      {row.number}
                      {row.best && (
                        <span className="ml-2 text-xs text-green">
                          mais rápida
                        </span>
                      )}
                      {row.worst && (
                        <span className="ml-2 text-xs text-danger">
                          mais lenta
                        </span>
                      )}
                    </td>
                    <td className="py-2 text-right">
                      {formatClock(row.split)}
                    </td>
                    <td className="py-2 text-right text-muted">
                      {formatClock(row.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
