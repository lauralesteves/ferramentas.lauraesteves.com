import { useEffect, useId, useState } from 'react';
import {
  Field,
  Panel,
  Segmented,
  Stat,
  StatGrid,
} from '../../../components/ui';
import { parseNumber } from '../../../lib/format';
import { formatMinutes, formatWhen } from '../_shared/a-tempo';
import { FOODS, type Method, thawMinutes, waterChanges } from './lib';

const range = ([a, b]: [number, number]) =>
  Math.round(a) === Math.round(b)
    ? formatMinutes(a)
    : `${formatMinutes(a)} a ${formatMinutes(b)}`;

export default function TempoDeDescongelamento() {
  const id = useId();
  const [foodId, setFoodId] = useState(FOODS[0].id);
  const [weight, setWeight] = useState('5');
  const [method, setMethod] = useState<Method>('geladeira');
  const [target, setTarget] = useState('');
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  const food = FOODS.find((f) => f.id === foodId) ?? FOODS[0];
  const r = thawMinutes(food, method, parseNumber(weight));
  const targetDate = target ? new Date(target) : null;
  const validTarget =
    targetDate && !Number.isNaN(targetDate.getTime()) ? targetDate : null;
  const startBy =
    r && validTarget ? new Date(validTarget.getTime() - r[1] * 60_000) : null;
  const late = startBy !== null && startBy.getTime() < now.getTime();

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="O que vai descongelar">
        <div className="flex flex-col gap-4">
          <Field label="Alimento" htmlFor={`${id}-food`}>
            <select
              id={`${id}-food`}
              className="input"
              value={foodId}
              onChange={(e) => setFoodId(e.target.value)}
            >
              {FOODS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Peso (kg)" htmlFor={`${id}-weight`}>
            <input
              id={`${id}-weight`}
              className="input"
              inputMode="decimal"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
            />
          </Field>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm text-muted">Método</span>
            <Segmented
              label="Método"
              value={method}
              onChange={setMethod}
              options={[
                { value: 'geladeira', label: 'Geladeira' },
                { value: 'agua', label: 'Água fria' },
              ]}
            />
          </div>
          <p className="text-xs text-muted">
            {method === 'geladeira'
              ? 'Na prateleira de baixo, a cerca de 4 °C, dentro de uma vasilha para segurar o líquido.'
              : 'Na embalagem bem fechada (ou em saco plástico), totalmente submerso em água fria, trocando a água a cada 30 minutos.'}
          </p>
          <Field
            label="Quando vai preparar? (opcional)"
            htmlFor={`${id}-target`}
            hint="Calcula até quando tirar do freezer."
          >
            <input
              id={`${id}-target`}
              type="datetime-local"
              className="input"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            />
          </Field>
        </div>
      </Panel>

      <div className="flex flex-col gap-4">
        <Panel title="Estimativa">
          <div aria-live="polite">
            {r ? (
              <div className="flex flex-col gap-4">
                <StatGrid>
                  <Stat label="Tempo" value={range(r)} highlight />
                  <Stat
                    label="Começando agora"
                    value={formatWhen(
                      new Date(now.getTime() + r[1] * 60_000),
                      now,
                    )}
                    hint="pronto até"
                  />
                  {method === 'agua' && (
                    <Stat
                      label="Trocas de água"
                      value={String(waterChanges(r[1]))}
                      hint="a cada 30 min"
                    />
                  )}
                </StatGrid>
                {startBy && (
                  <p
                    className={`rounded-xl border p-3 text-sm ${
                      late ? 'border-amber/40 bg-amber/10' : 'border-line bg-bg'
                    }`}
                  >
                    {late ? (
                      <>
                        Com este método já não dá tempo: seria preciso ter
                        começado às {formatWhen(startBy, now)}.
                        {method === 'geladeira' &&
                          ' Considere a água fria, que é bem mais rápida.'}
                      </>
                    ) : (
                      <>
                        Tire do freezer até{' '}
                        <strong className="gradient-text">
                          {formatWhen(startBy, now)}
                        </strong>
                        .
                      </>
                    )}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted">
                Informe um peso entre 0 e 50 kg.
              </p>
            )}
          </div>
          <p className="mt-4 text-xs text-muted">
            Estimativa baseada nas orientações do USDA (Departamento de
            Agricultura dos EUA): geladeira, cerca de 24 h para cada 2 a 2,5 kg;
            água fria, cerca de 30 min para cada 0,45 a 0,5 kg. Geladeiras mais
            frias ou peças muito grossas podem levar mais tempo.
          </p>
        </Panel>

        <Panel title="Segurança alimentar">
          <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm text-muted">
            <li>
              <strong className="text-text">
                Nunca descongele em temperatura ambiente
              </strong>{' '}
              (na pia ou em cima da mesa): a superfície passa horas na faixa de
              5 a 60 °C, onde bactérias se multiplicam.
            </li>
            <li>
              Na geladeira, depois de descongelado, {food.name.toLowerCase()}{' '}
              dura {food.fridgeDaysAfter} antes de ir ao fogo.
            </li>
            <li>Na água fria ou no micro-ondas, cozinhe logo em seguida.</li>
            <li>
              Dá para assar sem descongelar: conte cerca de 50% a mais de tempo
              de forno e confira a temperatura interna.
            </li>
          </ul>
        </Panel>
      </div>
    </div>
  );
}
