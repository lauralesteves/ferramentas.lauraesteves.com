import { useId, useState } from 'react';
import {
  Field,
  Panel,
  Segmented,
  Stat,
  StatGrid,
} from '../../../components/ui';
import { formatNumber, parseNumber } from '../../../lib/format';
import { CUP_ML, computeRice, RICE_TYPES, type Unit } from './lib';

export default function ProporcaoDeArrozEAgua() {
  const id = useId();
  const [typeId, setTypeId] = useState(RICE_TYPES[0].id);
  const [unit, setUnit] = useState<Unit>('xicaras');
  const [amount, setAmount] = useState('2');
  const type = RICE_TYPES.find((t) => t.id === typeId) ?? RICE_TYPES[0];
  const r = computeRice(type, parseNumber(amount), unit);
  const liquid = type.id === 'arboreo' ? 'Caldo' : 'Água';

  const changeUnit = (next: Unit) => {
    const n = parseNumber(amount);
    if (n > 0) {
      const converted =
        next === 'g' ? n * type.gramsPerCup : n / type.gramsPerCup;
      setAmount(formatNumber(converted, next === 'g' ? 0 : 2));
    }
    setUnit(next);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Arroz">
        <div className="flex flex-col gap-4">
          <Field label="Tipo de arroz" htmlFor={`${id}-type`}>
            <select
              id={`${id}-type`}
              className="input"
              value={typeId}
              onChange={(e) => setTypeId(e.target.value)}
            >
              {RICE_TYPES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </Field>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm text-muted">Medir em</span>
            <Segmented
              label="Unidade"
              value={unit}
              onChange={changeUnit}
              options={[
                { value: 'xicaras', label: `Xícaras (${CUP_ML} mL)` },
                { value: 'g', label: 'Gramas' },
              ]}
            />
          </div>
          <Field
            label={unit === 'g' ? 'Arroz cru (g)' : 'Arroz cru (xícaras)'}
            htmlFor={`${id}-amount`}
            hint={`1 xícara de ${CUP_ML} mL ≈ ${type.gramsPerCup} g deste arroz.`}
          >
            <input
              id={`${id}-amount`}
              className="input"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </Field>
          <p className="rounded-xl border border-line bg-bg p-3 text-sm text-muted">
            <strong className="text-text">Dica: </strong>
            {type.tip}
          </p>
        </div>
      </Panel>

      <Panel title="Resultado">
        <div aria-live="polite">
          {r ? (
            <StatGrid>
              <Stat
                label={liquid}
                value={`${formatNumber(r.waterMl, 0)} mL`}
                hint={`${formatNumber(r.waterMl / CUP_ML, 2)} xícaras · proporção 1:${formatNumber(type.ratio, 1)}`}
                highlight
              />
              <Stat
                label="Cozimento"
                value={`${type.cookMin} a ${type.cookMax} min`}
                hint={`+ ${type.rest} min de descanso tampado`}
              />
              <Stat
                label="Arroz cru"
                value={`${formatNumber(r.grams, 0)} g`}
                hint={`${formatNumber(r.cups, 2)} xícaras`}
              />
              <Stat
                label="Rende"
                value={`≈ ${formatNumber(r.cookedG / 1000, 2)} kg`}
                hint={`cerca de ${formatNumber(r.servings, 0)} porções`}
              />
            </StatGrid>
          ) : (
            <p className="text-sm text-muted">Informe a quantidade de arroz.</p>
          )}
        </div>
        <p className="mt-4 text-xs text-muted">
          Estimativa para panela comum tampada, em fogo baixo depois de ferver.
          Xícara brasileira de {CUP_ML} mL. Porção de acompanhamento: cerca de
          60 g de arroz cru por pessoa. Panela de pressão, panela elétrica e a
          marca do grão mudam a quantidade de água: siga também a embalagem.
        </p>
      </Panel>
    </div>
  );
}
