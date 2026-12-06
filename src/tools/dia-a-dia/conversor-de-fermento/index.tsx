import { useId, useState } from 'react';
import { Field, Panel, Stat, StatGrid } from '../../../components/ui';
import { formatNumber } from '../../../lib/format';
import { EstimateNote, NumField } from '../_shared/b-NumField';
import { num } from '../_shared/b-num';
import { convertYeast, LABELS, levainAdjust, type Yeast } from './lib';

const TYPES = Object.keys(LABELS) as Yeast[];

const HINTS: Record<Yeast, string> = {
  fresco: 'Tablete úmido de geladeira. Um tablete costuma ter 15 g.',
  instantaneo: 'Granulado, vai direto na farinha. Sachê comum: 10 g.',
  ativo: 'Granulado maior, precisa ser hidratado em água morna antes.',
  natural: 'Levain alimentado e no pico, com farinha e água em partes iguais.',
};

export default function ConversorDeFermento() {
  const id = useId();
  const [amount, setAmount] = useState('10');
  const [from, setFrom] = useState<Yeast>('instantaneo');

  const result = convertYeast(num(amount, Number.NaN), from);
  const adjust = result ? levainAdjust(result.natural) : null;

  return (
    <div className="grid gap-4 lg:grid-cols-[2fr_3fr]">
      <Panel title="Você tem na receita">
        <div className="flex flex-col gap-3">
          <NumField
            label="Quantidade"
            unit="g"
            value={amount}
            onChange={setAmount}
          />
          <Field
            label="Tipo de fermento"
            htmlFor={`${id}-tipo`}
            hint={HINTS[from]}
          >
            <select
              id={`${id}-tipo`}
              className="input"
              value={from}
              onChange={(e) => setFrom(e.target.value as Yeast)}
            >
              {TYPES.map((t) => (
                <option key={t} value={t}>
                  {LABELS[t]}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </Panel>

      <Panel title="Equivalências">
        <div aria-live="polite">
          {result ? (
            <>
              <StatGrid>
                {TYPES.map((t) => (
                  <Stat
                    key={t}
                    label={LABELS[t]}
                    value={`${formatNumber(result[t], t === 'natural' ? 0 : 1)} g`}
                    highlight={t !== from}
                    hint={t === from ? 'o que você informou' : undefined}
                  />
                ))}
              </StatGrid>
              {from !== 'natural' && adjust && (
                <p className="mt-4 text-sm text-muted">
                  Trocando por fermento natural: use cerca de{' '}
                  <strong className="text-text">
                    {formatNumber(result.natural, 0)} g de levain
                  </strong>{' '}
                  e tire{' '}
                  <strong className="text-text">
                    {formatNumber(adjust.flour, 0)} g de farinha
                  </strong>{' '}
                  e{' '}
                  <strong className="text-text">
                    {formatNumber(adjust.water, 0)} g de água
                  </strong>{' '}
                  da receita. A fermentação fica bem mais lenta (de 4 a 12 h
                  conforme a temperatura).
                </p>
              )}
              {from === 'natural' && adjust && (
                <p className="mt-4 text-sm text-muted">
                  Trocando o levain por fermento comercial, devolva{' '}
                  <strong className="text-text">
                    {formatNumber(adjust.flour, 0)} g de farinha
                  </strong>{' '}
                  e{' '}
                  <strong className="text-text">
                    {formatNumber(adjust.water, 0)} g de água
                  </strong>{' '}
                  à receita.
                </p>
              )}
            </>
          ) : (
            <p className="text-sm text-muted">
              Informe a quantidade em gramas.
            </p>
          )}
        </div>
        <EstimateNote>
          As proporções são aproximadas: fresco ≈ 3 × seco instantâneo e fresco
          ≈ 2,5 × seco ativo. A equivalência com fermento natural é só uma regra
          prática (cerca de 20 × o seco instantâneo) e depende muito da força do
          seu levain, da temperatura e do tempo de fermentação.
        </EstimateNote>
      </Panel>
    </div>
  );
}
