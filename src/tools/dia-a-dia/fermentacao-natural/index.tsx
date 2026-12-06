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
import { num } from '../_shared/b-num';
import { calcSourdough, flourFromDough } from './lib';

type Mode = 'farinha' | 'massa';

const g = (v: number, d = 0) => `${formatNumber(v, d)} g`;

export default function FermentacaoNatural() {
  const [mode, setMode] = useState<Mode>('farinha');
  const [flour, setFlour] = useState('1000');
  const [dough, setDough] = useState('1800');
  const [hydration, setHydration] = useState('75');
  const [levainPct, setLevainPct] = useState('20');
  const [levainHyd, setLevainHyd] = useState('100');
  const [salt, setSalt] = useState('2');

  const h = num(hydration, Number.NaN);
  const s = num(salt, 0);
  const totalFlour =
    mode === 'farinha'
      ? num(flour, Number.NaN)
      : flourFromDough(num(dough, Number.NaN), h, s);

  const r = calcSourdough({
    flour: totalFlour,
    hydration: h,
    levainPct: num(levainPct, 0),
    levainHydration: num(levainHyd, 100),
    salt: s,
  });

  const text = r
    ? [
        'Pão de fermentação natural',
        `Levain (${levainPct}%, hidratação ${levainHyd}%): ${g(r.levain)}`,
        `Farinha a adicionar: ${g(r.addFlour)}`,
        `Água a adicionar: ${g(r.addWater)}`,
        `Sal: ${g(r.salt, 1)}`,
        `Massa total: ${g(r.total)}`,
      ].join('\n')
    : '';

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Fórmula">
        <div className="flex flex-col gap-4">
          <Segmented<Mode>
            label="Partir de"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'farinha', label: 'Farinha total' },
              { value: 'massa', label: 'Peso da massa' },
            ]}
          />
          <div className="grid grid-cols-2 gap-3">
            {mode === 'farinha' ? (
              <NumField
                label="Farinha total"
                unit="g"
                value={flour}
                onChange={setFlour}
                hint="Inclui a farinha que está no levain."
              />
            ) : (
              <NumField
                label="Peso final da massa"
                unit="g"
                value={dough}
                onChange={setDough}
                hint="Ex.: 2 pães de 900 g = 1800 g."
              />
            )}
            <NumField
              label="Hidratação total"
              unit="%"
              value={hydration}
              onChange={setHydration}
              hint="Água total sobre a farinha total."
            />
            <NumField
              label="Levain"
              unit="%"
              value={levainPct}
              onChange={setLevainPct}
              hint="Peso do levain sobre a farinha total. Comum: 10 a 25%."
            />
            <NumField
              label="Hidratação do levain"
              unit="%"
              value={levainHyd}
              onChange={setLevainHyd}
              hint="100% = farinha e água em partes iguais."
            />
            <NumField label="Sal" unit="%" value={salt} onChange={setSalt} />
          </div>
        </div>
      </Panel>

      <Panel
        title="O que pesar"
        actions={<CopyButton value={text} label="Copiar receita" />}
      >
        <div aria-live="polite">
          {r ? (
            <>
              <StatGrid>
                <Stat label="Levain" value={g(r.levain)} highlight />
                <Stat
                  label="Farinha a adicionar"
                  value={g(r.addFlour)}
                  highlight
                />
                <Stat
                  label="Água a adicionar"
                  value={g(r.addWater)}
                  highlight
                />
                <Stat label="Sal" value={g(r.salt, 1)} />
                <Stat label="Massa total" value={g(r.total)} />
              </StatGrid>
              <h3 className="mt-5 mb-2 text-sm font-bold">Conferência</h3>
              <table className="w-full text-sm">
                <thead className="text-left text-muted">
                  <tr>
                    <th className="py-1 font-medium"> </th>
                    <th className="py-1 font-medium">Farinha</th>
                    <th className="py-1 font-medium">Água</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t border-line">
                    <td className="py-1">No levain</td>
                    <td>{g(r.levainFlour)}</td>
                    <td>{g(r.levainWater)}</td>
                  </tr>
                  <tr className="border-t border-line">
                    <td className="py-1">Adicionar</td>
                    <td>{g(r.addFlour)}</td>
                    <td>{g(r.addWater)}</td>
                  </tr>
                  <tr className="border-t border-line font-bold">
                    <td className="py-1">Total</td>
                    <td>{g(r.flour)}</td>
                    <td>{g(r.water)}</td>
                  </tr>
                </tbody>
              </table>
              {r.warnings.length > 0 && (
                <ul className="mt-3 list-disc pl-5 text-sm text-danger">
                  {r.warnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <p className="text-sm text-muted">
              Preencha a farinha (ou o peso da massa) e a hidratação.
            </p>
          )}
        </div>
        <EstimateNote>
          Farinhas diferentes absorvem água de forma diferente: integral pede
          mais, farinha fraca pede menos. Segure 5 a 10% da água para ajustar na
          mão.
        </EstimateNote>
      </Panel>
    </div>
  );
}
