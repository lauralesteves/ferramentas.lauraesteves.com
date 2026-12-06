import { useState } from 'react';
import {
  CopyButton,
  Panel,
  Segmented,
  Stat,
  StatGrid,
} from '../../../components/ui';
import { formatNumber } from '../../../lib/format';
import { EstimateNote, NumField } from '../_shared/b-NumField';
import { localId, num } from '../_shared/b-num';
import { fromPercents, fromWeights, KINDS, type Kind } from './lib';

type Mode = 'pesos' | 'porcentagens';

interface EditRow {
  id: string;
  name: string;
  kind: Kind;
  value: string;
}

const row = (name: string, kind: Kind, value: string): EditRow => ({
  id: localId('r'),
  name,
  kind,
  value,
});

const g = (v: number, d = 0) => `${formatNumber(v, d)} g`;
const pct = (v: number) => `${formatNumber(v, 1)}%`;

function RowsEditor({
  rows,
  setRows,
  unit,
  computed,
  computedLabel,
}: {
  rows: EditRow[];
  setRows: (rows: EditRow[]) => void;
  unit: string;
  computed: string[] | null;
  computedLabel: string;
}) {
  const update = (id: string, patch: Partial<EditRow>) =>
    setRows(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  return (
    <div className="flex flex-col gap-2">
      <div className="hidden grid-cols-[1fr_10rem_7rem_6rem_2.75rem] gap-2 text-xs text-muted sm:grid">
        <span>Ingrediente</span>
        <span>Tipo</span>
        <span>Valor ({unit})</span>
        <span>{computedLabel}</span>
        <span />
      </div>
      {rows.map((r, i) => (
        <div
          key={r.id}
          className="grid grid-cols-2 gap-2 border-b border-line pb-2 sm:grid-cols-[1fr_10rem_7rem_6rem_2.75rem] sm:border-0 sm:pb-0"
        >
          <input
            className="input col-span-2 sm:col-span-1"
            aria-label={`Nome do ingrediente ${i + 1}`}
            value={r.name}
            onChange={(e) => update(r.id, { name: e.target.value })}
          />
          <select
            className="input"
            aria-label={`Tipo do ingrediente ${i + 1}`}
            value={r.kind}
            onChange={(e) => update(r.id, { kind: e.target.value as Kind })}
          >
            {(Object.keys(KINDS) as Kind[]).map((k) => (
              <option key={k} value={k}>
                {KINDS[k].label}
              </option>
            ))}
          </select>
          <input
            className="input"
            inputMode="decimal"
            aria-label={`${r.name || 'Ingrediente'} em ${unit}`}
            value={r.value}
            onChange={(e) => update(r.id, { value: e.target.value })}
          />
          <output className="flex items-center text-sm text-cyan">
            {computed?.[i] ?? '—'}
          </output>
          <button
            type="button"
            className="btn btn-ghost !px-0"
            aria-label={`Remover ${r.name || 'ingrediente'}`}
            onClick={() => setRows(rows.filter((x) => x.id !== r.id))}
          >
            ×
          </button>
        </div>
      ))}
      <button
        type="button"
        className="btn btn-ghost self-start"
        onClick={() => setRows([...rows, row('', 'outro', '')])}
      >
        + Ingrediente
      </button>
    </div>
  );
}

export default function HidratacaoDoPao() {
  const [mode, setMode] = useState<Mode>('pesos');
  const [weights, setWeights] = useState<EditRow[]>(() => [
    row('Farinha de trigo', 'farinha', '1000'),
    row('Água', 'agua', '700'),
    row('Sal', 'sal', '20'),
    row('Fermento seco', 'fermento', '5'),
  ]);
  const [percents, setPercents] = useState<EditRow[]>(() => [
    row('Farinha de trigo', 'farinha', '100'),
    row('Água', 'agua', '70'),
    row('Sal', 'sal', '2'),
    row('Fermento seco', 'fermento', '0,5'),
  ]);
  const [total, setTotal] = useState('1000');

  const wRes = fromWeights(
    weights.map((r) => ({ name: r.name, kind: r.kind, value: num(r.value) })),
  );
  const pRes = fromPercents(
    percents.map((r) => ({ name: r.name, kind: r.kind, value: num(r.value) })),
    num(total, Number.NaN),
  );

  const text =
    mode === 'pesos' && wRes
      ? weights
          .map((r, i) => `${r.name}: ${r.value} g (${pct(wRes.percents[i])})`)
          .concat(`Hidratação: ${pct(wRes.hydration)}`)
          .join('\n')
      : mode === 'porcentagens' && pRes
        ? percents
            .map((r, i) => `${r.name}: ${g(pRes.weights[i])} (${r.value}%)`)
            .concat(`Hidratação: ${pct(pRes.hydration)}`)
            .join('\n')
        : '';

  return (
    <div className="flex flex-col gap-4">
      <Segmented<Mode>
        label="Sentido do cálculo"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'pesos', label: 'Pesos → porcentagens' },
          { value: 'porcentagens', label: 'Porcentagens → pesos' },
        ]}
      />
      <div className="grid gap-4 xl:grid-cols-[3fr_2fr]">
        <Panel
          title={mode === 'pesos' ? 'Ingredientes (g)' : 'Fórmula (%)'}
          actions={<CopyButton value={text} label="Copiar" />}
        >
          {mode === 'pesos' ? (
            <RowsEditor
              rows={weights}
              setRows={setWeights}
              unit="g"
              computedLabel="% padeiro"
              computed={wRes ? wRes.percents.map(pct) : null}
            />
          ) : (
            <div className="flex flex-col gap-4">
              <NumField
                label="Peso total da massa"
                unit="g"
                value={total}
                onChange={setTotal}
                className="max-w-xs"
              />
              <RowsEditor
                rows={percents}
                setRows={setPercents}
                unit="%"
                computedLabel="Peso"
                computed={pRes ? pRes.weights.map((w) => g(w)) : null}
              />
            </div>
          )}
        </Panel>

        <Panel title="Resultado">
          <div aria-live="polite">
            {mode === 'pesos' ? (
              wRes ? (
                <StatGrid>
                  <Stat
                    label="Hidratação"
                    value={pct(wRes.hydration)}
                    highlight
                  />
                  <Stat label="Farinha total" value={g(wRes.flour)} />
                  <Stat label="Água total" value={g(wRes.water)} />
                  <Stat label="Massa total" value={g(wRes.total)} />
                </StatGrid>
              ) : (
                <p className="text-sm text-muted">
                  Inclua pelo menos uma farinha (ou levain) com peso.
                </p>
              )
            ) : pRes ? (
              <StatGrid>
                <Stat
                  label="Hidratação"
                  value={pct(pRes.hydration)}
                  highlight
                />
                <Stat label="Farinha total" value={g(pRes.flour)} />
                <Stat label="Água total" value={g(pRes.water)} />
                <Stat label="Soma da fórmula" value={pct(pRes.totalPercent)} />
              </StatGrid>
            ) : (
              <p className="text-sm text-muted">
                Informe o peso total e pelo menos uma farinha.
              </p>
            )}
          </div>
          <p className="mt-3 text-sm text-muted">
            Na porcentagem de padeiro a farinha vale 100% e cada ingrediente é
            proporcional a ela. A hidratação conta a água que vem do leite, do
            ovo, da manteiga e do levain.
          </p>
          <EstimateNote>
            Os teores de água de leite, ovo e manteiga são médias. Até 65% a
            massa fica firme, 70 a 75% é aberta e acima de 80% fica bem mole.
          </EstimateNote>
        </Panel>
      </div>
    </div>
  );
}
