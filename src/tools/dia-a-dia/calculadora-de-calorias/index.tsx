import { useId, useState } from 'react';
import {
  Field,
  Panel,
  Segmented,
  Stat,
  StatGrid,
} from '../../../components/ui';
import { formatNumber, parseNumber } from '../../../lib/format';
import {
  ACTIVITY_LEVELS,
  bmi,
  bmiLabel,
  bmr,
  goals,
  type Inputs,
  MIN_KCAL,
  type Sex,
  tdee,
  validate,
} from './lib';

export default function CalculadoraDeCalorias() {
  const id = useId();
  const [sex, setSex] = useState<Sex>('feminino');
  const [age, setAge] = useState('30');
  const [weight, setWeight] = useState('65');
  const [height, setHeight] = useState('165');
  const [activity, setActivity] = useState('leve');

  const level =
    ACTIVITY_LEVELS.find((a) => a.id === activity) ?? ACTIVITY_LEVELS[0];
  const input: Inputs = {
    sex,
    age: parseNumber(age),
    weightKg: parseNumber(weight),
    heightCm: parseNumber(height),
    activityFactor: level.factor,
  };
  const error = validate(input);
  const ok = error === null;
  const imc = ok ? bmi(input.weightKg, input.heightCm) : Number.NaN;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Seus dados">
        <div className="flex flex-col gap-4">
          <Segmented
            label="Sexo biológico"
            value={sex}
            onChange={setSex}
            options={[
              { value: 'feminino', label: 'Feminino' },
              { value: 'masculino', label: 'Masculino' },
            ]}
          />
          <div className="grid grid-cols-3 gap-3">
            <Field label="Idade (anos)" htmlFor={`${id}-age`}>
              <input
                id={`${id}-age`}
                className="input"
                inputMode="numeric"
                value={age}
                onChange={(e) => setAge(e.target.value)}
              />
            </Field>
            <Field label="Peso (kg)" htmlFor={`${id}-w`}>
              <input
                id={`${id}-w`}
                className="input"
                inputMode="decimal"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
              />
            </Field>
            <Field label="Altura (cm)" htmlFor={`${id}-h`}>
              <input
                id={`${id}-h`}
                className="input"
                inputMode="decimal"
                value={height}
                onChange={(e) => setHeight(e.target.value)}
              />
            </Field>
          </div>
          <Field
            label="Nível de atividade"
            htmlFor={`${id}-act`}
            hint={`${level.description} Fator ${formatNumber(level.factor, 3)}.`}
          >
            <select
              id={`${id}-act`}
              className="input"
              value={activity}
              onChange={(e) => setActivity(e.target.value)}
            >
              {ACTIVITY_LEVELS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </Panel>

      <Panel title="Resultado">
        <div aria-live="polite">
          {!ok ? (
            <p className="text-sm text-muted">
              {error === 'incompleto'
                ? 'Preencha idade, peso e altura.'
                : error}
            </p>
          ) : (
            <>
              <StatGrid>
                <Stat
                  label="Metabolismo basal"
                  value={`${formatNumber(bmr(input), 0)} kcal`}
                  hint="TMB: em repouso total"
                />
                <Stat
                  label="Gasto diário"
                  value={`${formatNumber(tdee(input), 0)} kcal`}
                  hint="GET: com sua atividade"
                  highlight
                />
                <Stat
                  label="IMC"
                  value={formatNumber(imc, 1)}
                  hint={bmiLabel(imc)}
                />
              </StatGrid>
              <h3 className="mt-5 mb-2 text-sm font-bold">
                Meta diária por objetivo
              </h3>
              <ul className="divide-y divide-line rounded-xl border border-line bg-bg">
                {goals(input).map((g) => (
                  <li
                    key={g.id}
                    className={`flex items-center justify-between gap-3 px-3 py-2.5 ${
                      g.id === 'manter' ? 'bg-surface-2' : ''
                    }`}
                  >
                    <span>
                      <span className="font-medium">{g.label}</span>
                      <span className="block text-xs text-muted">
                        {g.delta === 0
                          ? 'igual ao gasto diário'
                          : `${g.delta > 0 ? '+' : '−'}${Math.abs(g.delta)} kcal/dia, ${g.hint}`}
                      </span>
                    </span>
                    <span className="text-right font-mono font-bold tabular-nums">
                      {formatNumber(g.kcal, 0)} kcal
                      {g.belowMinimum && (
                        <span className="block font-sans text-xs font-normal text-amber">
                          abaixo de {formatNumber(MIN_KCAL[sex], 0)} kcal
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        <p className="mt-4 text-xs text-muted">
          Estimativa pela equação de Mifflin-St Jeor (1990): TMB = 10 × peso
          (kg) + 6,25 × altura (cm) − 5 × idade + 5 (homens) ou − 161
          (mulheres), multiplicada pelo fator de atividade. O gasto real varia
          de pessoa para pessoa; dietas abaixo de 1.200 kcal (mulheres) ou 1.500
          kcal (homens) pedem acompanhamento de nutricionista ou médico. Não use
          para gestantes, lactantes ou menores de 15 anos.
        </p>
      </Panel>
    </div>
  );
}
