import { useId, useState } from 'react';
import {
  CopyButton,
  Field,
  Panel,
  Segmented,
  Stat,
  StatGrid,
} from '../../../components/ui';
import { formatNumber } from '../../../lib/format';
import { EstimateNote, NumField } from '../_shared/b-NumField';
import { localId, num } from '../_shared/b-num';
import { dilute, METHODS, type Method } from './lib';

interface EditIng {
  id: string;
  name: string;
  ml: string;
  abv: string;
}

const ing = (name: string, ml: string, abv: string): EditIng => ({
  id: localId('d'),
  name,
  ml,
  abv,
});

const ml = (v: number, d = 0) => `${formatNumber(v, d)} mL`;
const pct = (v: number) => `${formatNumber(v, 1)}%`;

export default function DiluicaoDeDrinks() {
  const id = useId();
  const [items, setItems] = useState<EditIng[]>(() => [
    ing('Gin', '30', '40'),
    ing('Campari', '30', '25'),
    ing('Vermute tinto', '30', '16'),
  ]);
  const [method, setMethod] = useState<Method>('mexido');
  const [dilution, setDilution] = useState(String(METHODS.mexido.default));
  const [servings, setServings] = useState('1');

  const chooseMethod = (m: Method) => {
    setMethod(m);
    if (m !== 'personalizado') setDilution(String(METHODS[m].default));
  };

  const d = num(dilution, Number.NaN);
  const r = dilute(
    items.map((i) => ({ name: i.name, ml: num(i.ml), abv: num(i.abv) })),
    d,
  );
  const n = Math.max(1, Math.floor(num(servings, 1)));

  const update = (idx: string, patch: Partial<EditIng>) =>
    setItems(items.map((i) => (i.id === idx ? { ...i, ...patch } : i)));

  const batchText = r
    ? [
        `Batch para ${n} dose${n > 1 ? 's' : ''}`,
        ...items
          .filter((i) => num(i.ml) > 0)
          .map((i) => `${i.name}: ${ml(num(i.ml) * n)}`),
        `Água (diluição ${formatNumber(d, 0)}%): ${ml(r.water * n)}`,
        `Total: ${ml(r.finalVolume * n)} a ${pct(r.abvFinal)}`,
      ].join('\n')
    : '';

  return (
    <div className="flex flex-col gap-4">
      <Panel title="Ingredientes">
        <div className="flex flex-col gap-2">
          <div className="hidden grid-cols-[1fr_7rem_7rem_2.75rem] gap-2 text-xs text-muted sm:grid">
            <span>Ingrediente</span>
            <span>Volume (mL)</span>
            <span>Teor alcoólico (%)</span>
            <span />
          </div>
          {items.map((i, k) => (
            <div
              key={i.id}
              className="grid grid-cols-[1fr_1fr_2.75rem] gap-2 border-b border-line pb-2 sm:grid-cols-[1fr_7rem_7rem_2.75rem] sm:border-0 sm:pb-0"
            >
              <input
                className="input col-span-3 sm:col-span-1"
                aria-label={`Nome do ingrediente ${k + 1}`}
                value={i.name}
                onChange={(e) => update(i.id, { name: e.target.value })}
              />
              <input
                className="input"
                inputMode="decimal"
                aria-label={`Volume de ${i.name || `ingrediente ${k + 1}`} em mL`}
                value={i.ml}
                onChange={(e) => update(i.id, { ml: e.target.value })}
              />
              <input
                className="input"
                inputMode="decimal"
                aria-label={`Teor alcoólico de ${i.name || `ingrediente ${k + 1}`} em %`}
                value={i.abv}
                onChange={(e) => update(i.id, { abv: e.target.value })}
              />
              <button
                type="button"
                className="btn btn-ghost !px-0"
                aria-label={`Remover ${i.name || `ingrediente ${k + 1}`}`}
                onClick={() => setItems(items.filter((x) => x.id !== i.id))}
              >
                ×
              </button>
            </div>
          ))}
          <button
            type="button"
            className="btn btn-ghost self-start"
            onClick={() => setItems([...items, ing('', '', '0')])}
          >
            + Ingrediente
          </button>
          <p className="text-xs text-muted">
            Sucos, xaropes e bitters sem álcool entram com 0%. Destilados ficam
            entre 35 e 50%, licores entre 15 e 30%, vermutes entre 15 e 18%.
          </p>
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Preparo">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">Método</span>
              <Segmented<Method>
                label="Método de preparo"
                value={method}
                onChange={chooseMethod}
                options={[
                  ...(
                    Object.keys(METHODS) as Exclude<Method, 'personalizado'>[]
                  ).map((k) => ({
                    value: k,
                    label: `${METHODS[k].label} (${METHODS[k].range})`,
                  })),
                  { value: 'personalizado', label: 'Outro' },
                ]}
              />
            </div>
            <Field
              label={`Diluição: ${Number.isFinite(d) ? formatNumber(d, 0) : '—'}%`}
              htmlFor={`${id}-dil`}
              hint="Água do gelo derretido, em % do volume antes de gelar."
            >
              <input
                id={`${id}-dil`}
                type="range"
                min={0}
                max={60}
                step={1}
                value={Number.isFinite(d) ? d : 0}
                onChange={(e) => {
                  setDilution(e.target.value);
                  setMethod('personalizado');
                }}
              />
            </Field>
            <NumField
              label="Doses para o batch"
              value={servings}
              onChange={setServings}
              className="max-w-xs"
              hint="Para preparar com antecedência e já com a água da diluição."
            />
          </div>
        </Panel>

        <Panel
          title="Resultado"
          actions={<CopyButton value={batchText} label="Copiar batch" />}
        >
          <div aria-live="polite">
            {r ? (
              <>
                <StatGrid>
                  <Stat label="Teor final" value={pct(r.abvFinal)} highlight />
                  <Stat
                    label="Volume final"
                    value={ml(r.finalVolume)}
                    highlight
                  />
                  <Stat label="Água do gelo" value={ml(r.water, 1)} />
                  <Stat label="Teor antes de gelar" value={pct(r.abvBefore)} />
                  <Stat label="Volume antes" value={ml(r.volume)} />
                  <Stat
                    label="Álcool puro"
                    value={`${formatNumber(r.alcoholGrams, 1)} g`}
                    hint={ml(r.alcohol, 1)}
                  />
                </StatGrid>
                {n > 1 && (
                  <pre className="mt-4 whitespace-pre-wrap rounded-xl border border-line bg-bg p-3 font-sans text-sm">
                    {batchText}
                  </pre>
                )}
              </>
            ) : (
              <p className="text-sm text-muted">
                Informe ao menos um ingrediente com volume.
              </p>
            )}
          </div>
          <EstimateNote>
            A diluição real depende do gelo, do tempo e da temperatura. Os
            intervalos são referências de bar: mexido 20 a 25%, batido 25 a 30%,
            montado no gelo cerca de 10 a 15% no começo, aumentando enquanto o
            drink fica no copo.
          </EstimateNote>
        </Panel>
      </div>
    </div>
  );
}
