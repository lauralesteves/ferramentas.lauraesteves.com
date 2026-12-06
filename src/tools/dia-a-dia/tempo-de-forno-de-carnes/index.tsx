import { useEffect, useId, useState } from 'react';
import { Field, Panel, Stat, StatGrid } from '../../../components/ui';
import { formatNumber, parseNumber } from '../../../lib/format';
import { formatMinutes, formatWhen, parseTimeOfDay } from '../_shared/a-tempo';
import { MEATS, nextOccurrence, roast, schedule } from './lib';

const span = ([a, b]: [number, number]) =>
  a === b ? formatMinutes(a) : `${formatMinutes(a)} a ${formatMinutes(b)}`;

export default function TempoDeFornoDeCarnes() {
  const id = useId();
  const [meatId, setMeatId] = useState(MEATS[0].id);
  const meat = MEATS.find((m) => m.id === meatId) ?? MEATS[0];
  const [weight, setWeight] = useState('5');
  const [oven, setOven] = useState(String(MEATS[0].refOven));
  const [donenessId, setDonenessId] = useState(MEATS[0].refDoneness);
  const [serveAt, setServeAt] = useState('');
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  const chooseMeat = (next: string) => {
    const m = MEATS.find((x) => x.id === next) ?? MEATS[0];
    setMeatId(m.id);
    setOven(String(m.refOven));
    setDonenessId(m.refDoneness);
  };

  const ovenC = parseNumber(oven);
  const done =
    meat.doneness.find((d) => d.id === donenessId) ?? meat.doneness[0];
  const r = roast(meat, parseNumber(weight), ovenC, done.id);
  const serveMinutes = parseTimeOfDay(serveAt);
  const plan =
    r && Number.isFinite(serveMinutes)
      ? schedule(r, nextOccurrence(serveMinutes, now))
      : null;
  const ovenOutside =
    Number.isFinite(ovenC) &&
    (ovenC < meat.ovenRange[0] || ovenC > meat.ovenRange[1]);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Carne e forno">
        <div className="flex flex-col gap-4">
          <Field label="Carne" htmlFor={`${id}-meat`}>
            <select
              id={`${id}-meat`}
              className="input"
              value={meatId}
              onChange={(e) => chooseMeat(e.target.value)}
            >
              {MEATS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Peso (kg)" htmlFor={`${id}-weight`}>
              <input
                id={`${id}-weight`}
                className="input"
                inputMode="decimal"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
              />
            </Field>
            <Field
              label="Forno (°C)"
              htmlFor={`${id}-oven`}
              hint={`Usual: ${meat.ovenRange[0]} a ${meat.ovenRange[1]} °C`}
            >
              <input
                id={`${id}-oven`}
                className="input"
                inputMode="numeric"
                value={oven}
                onChange={(e) => setOven(e.target.value)}
              />
            </Field>
          </div>
          <Field label="Ponto" htmlFor={`${id}-done`}>
            <select
              id={`${id}-done`}
              className="input"
              value={done.id}
              onChange={(e) => setDonenessId(e.target.value)}
              disabled={meat.doneness.length === 1}
            >
              {meat.doneness.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
          </Field>
          <Field
            label="Servir às (opcional)"
            htmlFor={`${id}-serve`}
            hint="Monta o horário de pré-aquecer e de pôr no forno."
          >
            <input
              id={`${id}-serve`}
              type="time"
              className="input"
              value={serveAt}
              onChange={(e) => setServeAt(e.target.value)}
            />
          </Field>
          <p className="rounded-xl border border-line bg-bg p-3 text-sm text-muted">
            <strong className="text-text">Dica: </strong>
            {meat.tip}
          </p>
        </div>
      </Panel>

      <div className="flex flex-col gap-4">
        <Panel title="Estimativa">
          <div aria-live="polite" className="flex flex-col gap-4">
            {r ? (
              <StatGrid>
                <Stat label="Tempo de forno" value={span(r.cook)} highlight />
                <Stat
                  label="Temperatura interna"
                  value={`${done.internal} °C`}
                  hint="no centro da peça"
                />
                <Stat
                  label="Descanso"
                  value={span(r.rest)}
                  hint="coberto com alumínio"
                />
              </StatGrid>
            ) : (
              <p className="text-sm text-muted">
                {Number.isFinite(ovenC) && ovenC < done.internal + 20
                  ? `Forno baixo demais para chegar a ${done.internal} °C.`
                  : 'Informe peso (até 30 kg) e temperatura do forno.'}
              </p>
            )}
            {r && ovenOutside && (
              <p className="text-sm text-amber">
                Temperatura fora da faixa usual: a estimativa fica menos
                confiável.
              </p>
            )}
            {plan && (
              <div>
                <h3 className="mb-2 text-sm font-bold">Linha do tempo</h3>
                <ol className="divide-y divide-line rounded-xl border border-line bg-bg text-sm">
                  {(
                    [
                      ['Ligar o forno (pré-aquecer)', plan.preheat],
                      ['Colocar a carne no forno', plan.intoOven],
                      ['Começar a medir a temperatura', plan.checkFrom],
                      [`Tirar do forno (${done.internal} °C)`, plan.outOfOven],
                      ['Servir', plan.serve],
                    ] as const
                  ).map(([label, date]) => (
                    <li
                      key={label}
                      className="flex items-center justify-between gap-3 px-3 py-2"
                    >
                      <span>{label}</span>
                      <span className="font-mono tabular-nums">
                        {formatWhen(date, now)}
                      </span>
                    </li>
                  ))}
                </ol>
                {plan.preheat.getTime() < now.getTime() && (
                  <p className="mt-2 text-sm text-amber">
                    Já passou da hora de começar para servir nesse horário.
                  </p>
                )}
              </div>
            )}
          </div>
          <p className="mt-4 text-xs text-muted">
            Estimativa para carne saindo da geladeira, em forno convencional
            preaquecido. Base: tabelas de assar do USDA FSIS e receitas de
            referência, convertidas para kg e °C (
            {formatNumber(meat.minPerKg[0], 0)} a{' '}
            {formatNumber(meat.minPerKg[1], 0)} min/kg a {meat.refOven} °C para
            esta carne). Formato da peça, osso, forno e assadeira mudam muito o
            tempo: o que vale é o termômetro de cozinha na parte mais grossa,
            sem encostar no osso. A temperatura sobe mais 2 a 5 °C durante o
            descanso.
          </p>
        </Panel>
      </div>
    </div>
  );
}
