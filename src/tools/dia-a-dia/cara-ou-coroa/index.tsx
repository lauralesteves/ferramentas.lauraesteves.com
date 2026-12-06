import { useEffect, useId, useRef, useState } from 'react';
import { Field, Panel, Stat, StatGrid } from '../../../components/ui';
import { formatNumber } from '../../../lib/format';
import { secureRandomInt } from '../_shared/a-random';
import { flip, MAX_COINS, type Side, stats } from './lib';

const sideLabel = (side: Side | null) =>
  side === 'cara' ? 'Cara' : side === 'coroa' ? 'Coroa' : '—';

function Coin({ side }: { side: Side }) {
  return (
    <span
      className={`inline-flex size-16 items-center justify-center rounded-full border-2 font-title text-xs font-bold uppercase tracking-wide sm:size-20 ${
        side === 'cara'
          ? 'border-cyan bg-cyan/10 text-cyan'
          : 'border-purple bg-purple/10 text-purple'
      }`}
    >
      {side}
    </span>
  );
}

export default function CaraOuCoroa() {
  const id = useId();
  const [coins, setCoins] = useState('1');
  const [sequence, setSequence] = useState<Side[]>([]);
  const [last, setLast] = useState<Side[]>([]);
  const [round, setRound] = useState(0);
  const area = useRef<HTMLDivElement>(null);

  const parsed = Math.trunc(Number(coins));
  const count =
    Number.isFinite(parsed) && parsed >= 1 ? Math.min(MAX_COINS, parsed) : 1;

  const play = () => {
    const result = flip(count, secureRandomInt);
    setLast(result);
    setSequence((s) => [...s, ...result]);
    setRound((r) => r + 1);
  };

  useEffect(() => {
    if (round === 0 || !area.current) return;
    const reduce = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    if (reduce || typeof area.current.animate !== 'function') return;
    area.current.animate(
      [
        { transform: 'rotateY(0deg) translateY(0)' },
        { transform: 'rotateY(540deg) translateY(-12px)', offset: 0.6 },
        { transform: 'rotateY(720deg) translateY(0)' },
      ],
      { duration: 550, easing: 'cubic-bezier(.2,.7,.3,1)' },
    );
  }, [round]);

  const all = stats(sequence);
  const batch = stats(last);
  const pctCara = all.total ? (all.cara / all.total) * 100 : 50;

  return (
    <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
      <Panel>
        <div className="flex flex-col items-center gap-5 py-4">
          <div
            ref={area}
            className="flex min-h-24 flex-wrap items-center justify-center gap-2 [perspective:600px]"
          >
            {last.length === 0 ? (
              <p className="text-sm text-muted">Clique em Jogar.</p>
            ) : last.length <= 24 ? (
              last.map((side, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: posição fixa da moeda na jogada
                <Coin key={i} side={side} />
              ))
            ) : (
              <p className="font-title text-3xl font-bold">
                <span className="text-cyan">{batch.cara} caras</span>
                <span className="text-muted"> · </span>
                <span className="text-purple">{batch.coroa} coroas</span>
              </p>
            )}
          </div>
          <p aria-live="polite" className="sr-only">
            {last.length === 1
              ? `Deu ${last[0]}.`
              : last.length > 1
                ? `${batch.cara} caras e ${batch.coroa} coroas.`
                : ''}
          </p>
          {last.length === 1 && (
            <p className="font-title text-2xl font-bold">
              Deu {sideLabel(last[0])}!
            </p>
          )}
          {last.length > 1 && last.length <= 24 && (
            <p className="text-sm text-muted">
              {batch.cara} caras e {batch.coroa} coroas nesta jogada.
            </p>
          )}
          <div className="flex flex-wrap items-end justify-center gap-3">
            <Field label="Moedas" htmlFor={`${id}-coins`}>
              <input
                id={`${id}-coins`}
                className="input w-24 text-center"
                inputMode="numeric"
                value={coins}
                onChange={(e) => setCoins(e.target.value)}
              />
            </Field>
            <button
              type="button"
              className="btn btn-primary min-w-32"
              onClick={play}
            >
              Jogar {count > 1 ? `${count} moedas` : 'moeda'}
            </button>
          </div>
          <p className="text-xs text-muted">
            Até {MAX_COINS} moedas por vez, sorteadas com o gerador
            criptográfico do navegador.
          </p>
        </div>
      </Panel>

      <Panel
        title="Placar"
        actions={
          sequence.length > 0 && (
            <button
              type="button"
              className="btn btn-ghost !min-h-9 !px-3 text-sm"
              onClick={() => {
                setSequence([]);
                setLast([]);
              }}
            >
              Zerar
            </button>
          )
        }
      >
        <StatGrid>
          <Stat
            label="Caras"
            value={formatNumber(all.cara, 0)}
            hint={all.total ? `${formatNumber(pctCara, 1)}%` : undefined}
          />
          <Stat
            label="Coroas"
            value={formatNumber(all.coroa, 0)}
            hint={all.total ? `${formatNumber(100 - pctCara, 1)}%` : undefined}
          />
          <Stat label="Lançamentos" value={formatNumber(all.total, 0)} />
        </StatGrid>
        <div
          className="mt-4 flex h-3 overflow-hidden rounded-full bg-bg"
          aria-hidden="true"
        >
          <div className="bg-cyan" style={{ width: `${pctCara}%` }} />
          <div className="flex-1 bg-purple" />
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-xl border border-line bg-bg p-3">
            <dt className="text-xs uppercase tracking-wide text-muted">
              Maior sequência
            </dt>
            <dd className="mt-1 font-bold">
              {all.longest.length
                ? `${all.longest.length} × ${sideLabel(all.longest.side)}`
                : '—'}
            </dd>
          </div>
          <div className="rounded-xl border border-line bg-bg p-3">
            <dt className="text-xs uppercase tracking-wide text-muted">
              Sequência atual
            </dt>
            <dd className="mt-1 font-bold">
              {all.current.length
                ? `${all.current.length} × ${sideLabel(all.current.side)}`
                : '—'}
            </dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-muted">
          Sequências contam as moedas na ordem em que saíram, inclusive dentro
          de uma jogada com várias moedas.
        </p>
      </Panel>
    </div>
  );
}
