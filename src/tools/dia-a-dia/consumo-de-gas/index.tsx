import { useState } from 'react';
import { Panel, Segmented, Stat, StatGrid } from '../../../components/ui';
import { formatCurrency, formatNumber } from '../../../lib/format';
import { EstimateNote, NumField } from '../_shared/b-NumField';
import { localId, num } from '../_shared/b-num';
import { CYLINDERS, gasUsage, TYPICAL_RATES } from './lib';

type Cyl = keyof typeof CYLINDERS | 'outro';

interface EditBurner {
  id: string;
  name: string;
  rate: string;
  hours: string;
}

const burner = (name: string, rate: string, hours: string): EditBurner => ({
  id: localId('b'),
  name,
  rate,
  hours,
});

const fmtRate = (n: number) => String(n).replace('.', ',');

export default function ConsumoDeGas() {
  const [cyl, setCyl] = useState<Cyl>('P13');
  const [customKg, setCustomKg] = useState('8');
  const [price, setPrice] = useState('115');
  const [burners, setBurners] = useState<EditBurner[]>(() => [
    burner('Boca normal', '0,2', '1'),
    burner('Boca normal', '0,2', '0,5'),
    burner('Forno', '0,3', '0,25'),
  ]);

  const kgCyl = cyl === 'outro' ? num(customKg) : CYLINDERS[cyl].kg;
  const r = gasUsage(
    burners.map((b) => ({
      name: b.name,
      rate: num(b.rate),
      hours: num(b.hours),
    })),
    kgCyl,
    num(price),
  );

  const update = (id: string, patch: Partial<EditBurner>) =>
    setBurners(burners.map((b) => (b.id === id ? { ...b, ...patch } : b)));

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 lg:grid-cols-[2fr_3fr]">
        <Panel title="Botijão">
          <div className="flex flex-col gap-4">
            <Segmented<Cyl>
              label="Tamanho do botijão"
              value={cyl}
              onChange={setCyl}
              options={[
                ...(Object.keys(CYLINDERS) as (keyof typeof CYLINDERS)[]).map(
                  (k) => ({
                    value: k,
                    label: k,
                  }),
                ),
                { value: 'outro', label: 'Outro' },
              ]}
            />
            {cyl === 'outro' ? (
              <NumField
                label="Gás no botijão"
                unit="kg"
                value={customKg}
                onChange={setCustomKg}
              />
            ) : (
              <p className="text-xs text-muted">{CYLINDERS[cyl].label}</p>
            )}
            <NumField
              label="Preço do botijão"
              unit="R$"
              value={price}
              onChange={setPrice}
              hint="Valor pago na recarga, com entrega."
            />
          </div>
        </Panel>

        <Panel title="Uso por dia">
          <div className="flex flex-col gap-2">
            <div className="hidden grid-cols-[1fr_7rem_7rem_2.75rem] gap-2 text-xs text-muted sm:grid">
              <span>Queimador</span>
              <span>Consumo (kg/h)</span>
              <span>Horas por dia</span>
              <span />
            </div>
            {burners.map((b, i) => (
              <div
                key={b.id}
                className="grid grid-cols-[1fr_1fr_2.75rem] gap-2 border-b border-line pb-2 sm:grid-cols-[1fr_7rem_7rem_2.75rem] sm:border-0 sm:pb-0"
              >
                <input
                  className="input col-span-3 sm:col-span-1"
                  aria-label={`Nome do queimador ${i + 1}`}
                  value={b.name}
                  onChange={(e) => update(b.id, { name: e.target.value })}
                />
                <input
                  className="input"
                  inputMode="decimal"
                  aria-label={`Consumo de ${b.name || `queimador ${i + 1}`} em kg por hora`}
                  value={b.rate}
                  onChange={(e) => update(b.id, { rate: e.target.value })}
                />
                <input
                  className="input"
                  inputMode="decimal"
                  aria-label={`Horas por dia de ${b.name || `queimador ${i + 1}`}`}
                  value={b.hours}
                  onChange={(e) => update(b.id, { hours: e.target.value })}
                />
                <button
                  type="button"
                  className="btn btn-ghost !px-0"
                  aria-label={`Remover ${b.name || `queimador ${i + 1}`}`}
                  onClick={() =>
                    setBurners(burners.filter((x) => x.id !== b.id))
                  }
                >
                  ×
                </button>
              </div>
            ))}
            <div className="flex flex-wrap gap-2">
              {TYPICAL_RATES.map((t) => (
                <button
                  key={t.name}
                  type="button"
                  className="btn btn-ghost !min-h-9 text-sm"
                  onClick={() =>
                    setBurners([
                      ...burners,
                      burner(t.name, fmtRate(t.rate), '0,5'),
                    ])
                  }
                >
                  + {t.name} ({fmtRate(t.rate)} kg/h)
                </button>
              ))}
            </div>
            <p className="text-xs text-muted">
              Horas em decimal: 0,5 = 30 min, 0,25 = 15 min. Valores típicos:
              boca normal ~0,2 kg/h, boca grande e forno ~0,3 kg/h (chama alta).
              Em fogo baixo o consumo cai bastante.
            </p>
          </div>
        </Panel>
      </div>

      <Panel title="Resultado">
        <div aria-live="polite">
          {r ? (
            <StatGrid>
              <Stat
                label="O botijão dura"
                value={`${formatNumber(r.days, 0)} dias`}
                highlight
                hint={
                  r.days >= 60
                    ? `cerca de ${formatNumber(r.days / 30, 1)} meses`
                    : undefined
                }
              />
              <Stat
                label="Custo por mês"
                value={formatCurrency(r.costPerMonth)}
                highlight
              />
              <Stat
                label="Consumo por dia"
                value={`${formatNumber(r.daily, 2)} kg`}
              />
              <Stat
                label="Consumo por mês"
                value={`${formatNumber(r.monthly, 1)} kg`}
              />
              <Stat
                label="Botijões por mês"
                value={formatNumber(r.cylindersPerMonth, 2)}
              />
              <Stat
                label="Custo por dia"
                value={formatCurrency(r.costPerDay)}
              />
              <Stat label="Preço do kg" value={formatCurrency(r.costPerKg)} />
            </StatGrid>
          ) : (
            <p className="text-sm text-muted">
              Informe ao menos um queimador com consumo e horas de uso.
            </p>
          )}
        </div>
        <EstimateNote>
          O consumo real depende da potência do fogão, da altura da chama, do
          tamanho da panela e do uso da tampa. Mês calculado com 30 dias.
        </EstimateNote>
      </Panel>
    </div>
  );
}
