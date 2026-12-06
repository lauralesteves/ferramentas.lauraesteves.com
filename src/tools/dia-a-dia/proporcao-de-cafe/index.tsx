import { useId, useState } from 'react';
import {
  Field,
  Panel,
  Segmented,
  Stat,
  StatGrid,
} from '../../../components/ui';
import { formatNumber, parseNumber } from '../../../lib/format';
import { type Basis, METHODS, recipe, tablespoons } from './lib';

export default function ProporcaoDeCafe() {
  const id = useId();
  const [methodId, setMethodId] = useState(METHODS[0].id);
  const method = METHODS.find((m) => m.id === methodId) ?? METHODS[0];
  const [ratio, setRatio] = useState(String(METHODS[0].default));
  const [basis, setBasis] = useState<Basis>('cafe');
  const [amount, setAmount] = useState(String(METHODS[0].typicalDose));

  const chooseMethod = (next: string) => {
    const m = METHODS.find((x) => x.id === next) ?? METHODS[0];
    setMethodId(m.id);
    setRatio(formatNumber(m.default, 1));
    setBasis('cafe');
    setAmount(String(m.typicalDose));
  };

  const ratioN = parseNumber(ratio);
  const r = recipe(method, ratioN, basis, parseNumber(amount));
  const outside =
    Number.isFinite(ratioN) && (ratioN < method.min || ratioN > method.max);
  const waterWord = method.yieldRatio ? 'Bebida' : 'Água';

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Método e quantidade">
        <div className="flex flex-col gap-4">
          <Field label="Método" htmlFor={`${id}-method`}>
            <select
              id={`${id}-method`}
              className="input"
              value={methodId}
              onChange={(e) => chooseMethod(e.target.value)}
            >
              {METHODS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} (1:{formatNumber(m.min, 1)} a 1:
                  {formatNumber(m.max, 1)})
                </option>
              ))}
            </select>
          </Field>
          <Field
            label={`Proporção 1:${Number.isFinite(ratioN) ? formatNumber(ratioN, 1) : '?'} (${method.yieldRatio ? 'café : bebida' : 'café : água'})`}
            htmlFor={`${id}-ratio`}
            hint={`Faixa sugerida: 1:${formatNumber(method.min, 1)} a 1:${formatNumber(method.max, 1)}. Número maior = café mais suave.`}
          >
            <div className="flex items-center gap-3">
              <input
                type="range"
                aria-label="Ajuste da proporção"
                min={method.yieldRatio ? 1 : 4}
                max={method.yieldRatio ? 4 : 20}
                step={0.5}
                value={Number.isFinite(ratioN) ? ratioN : method.default}
                onChange={(e) =>
                  setRatio(formatNumber(Number(e.target.value), 1))
                }
                className="flex-1"
              />
              <input
                id={`${id}-ratio`}
                className="input w-20 text-center"
                inputMode="decimal"
                value={ratio}
                onChange={(e) => setRatio(e.target.value)}
              />
            </div>
          </Field>
          {outside && (
            <p className="text-sm text-amber">
              Fora da faixa comum para {method.name.toLowerCase()}.
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm text-muted">Partir de</span>
            <Segmented
              label="Partir de"
              value={basis}
              onChange={setBasis}
              options={[
                { value: 'cafe', label: 'Café (g)' },
                {
                  value: 'agua',
                  label: method.yieldRatio ? 'Bebida (mL)' : 'Água (mL)',
                },
              ]}
            />
          </div>
          <Field
            label={
              basis === 'cafe'
                ? 'Café (g)'
                : method.yieldRatio
                  ? 'Bebida desejada (mL)'
                  : 'Água (mL)'
            }
            htmlFor={`${id}-amount`}
          >
            <input
              id={`${id}-amount`}
              className="input"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </Field>
        </div>
      </Panel>

      <div className="flex flex-col gap-4">
        <Panel title="Receita">
          <div aria-live="polite">
            {r ? (
              <StatGrid>
                <Stat
                  label="Café"
                  value={`${formatNumber(r.coffeeG, 1)} g`}
                  hint={`≈ ${formatNumber(tablespoons(r.coffeeG), 1)} colheres de sopa rasas`}
                  highlight={basis === 'agua'}
                />
                <Stat
                  label={waterWord}
                  value={`${formatNumber(r.waterMl, 0)} mL`}
                  hint={method.yieldRatio ? 'na xícara (g ≈ mL)' : undefined}
                  highlight={basis === 'cafe'}
                />
                {!method.yieldRatio && (
                  <Stat
                    label="Na xícara"
                    value={`≈ ${formatNumber(r.beverageMl, 0)} mL`}
                    hint="o pó retém parte da água"
                  />
                )}
              </StatGrid>
            ) : (
              <p className="text-sm text-muted">
                Informe uma proporção e uma quantidade maiores que zero.
              </p>
            )}
          </div>
        </Panel>
        <Panel title={`Dicas: ${method.name}`}>
          <dl className="grid gap-2 text-sm">
            <div>
              <dt className="inline font-medium">Moagem: </dt>
              <dd className="inline text-muted">{method.grind}</dd>
            </div>
            <div>
              <dt className="inline font-medium">Temperatura: </dt>
              <dd className="inline text-muted">{method.temperature}</dd>
            </div>
            <div>
              <dt className="inline font-medium">Tempo: </dt>
              <dd className="inline text-muted">{method.time}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-muted">
            Proporções de referência usadas por baristas (base: recomendações da
            SCA para coado, cerca de 55 a 60 g por litro). Uma balança de
            cozinha dá mais precisão que colheres. Ajuste ao seu gosto. No cold
            brew, o resultado é um concentrado: dilua na hora de servir, se
            preferir.
          </p>
        </Panel>
      </div>
    </div>
  );
}
