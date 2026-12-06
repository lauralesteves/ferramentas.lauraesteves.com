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
import { calcPizza, type PizzaStyle, PRESETS, type YeastType } from './lib';

type Style = PizzaStyle | 'personalizada';

const g = (value: number, decimals = 0) => `${formatNumber(value, decimals)} g`;

export default function MassaDePizza() {
  const [style, setStyle] = useState<Style>('napolitana');
  const [pizzas, setPizzas] = useState('4');
  const [ball, setBall] = useState(String(PRESETS.napolitana.ballWeight));
  const [hydration, setHydration] = useState('63');
  const [salt, setSalt] = useState('2,8');
  const [yeast, setYeast] = useState('0,2');
  const [yeastType, setYeastType] = useState<YeastType>('fresco');
  const [oil, setOil] = useState('0');
  const [sugar, setSugar] = useState('0');
  const [waste, setWaste] = useState('2');

  const fmt = (v: number) => String(v).replace('.', ',');

  const applyStyle = (next: Style) => {
    setStyle(next);
    if (next === 'personalizada') return;
    const p = PRESETS[next];
    setBall(fmt(p.ballWeight));
    setHydration(fmt(p.hydration));
    setSalt(fmt(p.salt));
    setYeast(fmt(p.yeast));
    setYeastType(p.yeastType);
    setOil(fmt(p.oil));
    setSugar(fmt(p.sugar));
  };

  // qualquer ajuste manual vira "personalizada"
  const edit = (setter: (v: string) => void) => (v: string) => {
    setter(v);
    setStyle('personalizada');
  };

  const result = calcPizza({
    pizzas: num(pizzas, Number.NaN),
    ballWeight: num(ball, Number.NaN),
    hydration: num(hydration, Number.NaN),
    salt: num(salt, 0),
    yeast: num(yeast, 0),
    yeastType,
    oil: num(oil, 0),
    sugar: num(sugar, 0),
    waste: num(waste, 0),
  });

  const yeastName =
    yeastType === 'seco' ? 'Fermento seco instantâneo' : 'Fermento fresco';
  const otherName =
    yeastType === 'seco' ? 'fermento fresco' : 'fermento seco instantâneo';

  const recipe = result
    ? [
        `Massa de pizza: ${pizzas} × ${ball} g${style !== 'personalizada' ? ` (${PRESETS[style].label})` : ''}`,
        `Farinha: ${g(result.flour)}`,
        `Água: ${g(result.water)} (${hydration}%)`,
        `Sal: ${g(result.salt, 1)} (${salt}%)`,
        `${yeastName}: ${g(result.yeast, 1)} (${yeast}%)`,
        result.oil > 0 ? `Azeite: ${g(result.oil, 1)} (${oil}%)` : '',
        result.sugar > 0 ? `Açúcar: ${g(result.sugar, 1)} (${sugar}%)` : '',
        `Total: ${g(result.total)}`,
      ]
        .filter(Boolean)
        .join('\n')
    : '';

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Receita">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium">Estilo</span>
            <Segmented<Style>
              label="Estilo de pizza"
              value={style}
              onChange={applyStyle}
              options={[
                ...(Object.keys(PRESETS) as PizzaStyle[]).map((k) => ({
                  value: k,
                  label: PRESETS[k].label,
                })),
                { value: 'personalizada', label: 'Personalizada' },
              ]}
            />
            {style !== 'personalizada' && (
              <p className="text-xs text-muted">{PRESETS[style].description}</p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <NumField
              label="Número de pizzas"
              value={pizzas}
              onChange={setPizzas}
            />
            <NumField
              label="Peso por bolinha"
              unit="g"
              value={ball}
              onChange={edit(setBall)}
            />
            <NumField
              label="Hidratação"
              unit="%"
              value={hydration}
              onChange={edit(setHydration)}
              hint="Água sobre o peso da farinha."
            />
            <NumField
              label="Sal"
              unit="%"
              value={salt}
              onChange={edit(setSalt)}
            />
            <NumField
              label="Fermento"
              unit="%"
              value={yeast}
              onChange={edit(setYeast)}
            />
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">Tipo de fermento</span>
              <Segmented<YeastType>
                label="Tipo de fermento"
                value={yeastType}
                onChange={(v) => {
                  setYeastType(v);
                  setStyle('personalizada');
                }}
                options={[
                  { value: 'seco', label: 'Seco' },
                  { value: 'fresco', label: 'Fresco' },
                ]}
              />
            </div>
            <NumField
              label="Azeite"
              unit="%"
              value={oil}
              onChange={edit(setOil)}
            />
            <NumField
              label="Açúcar"
              unit="%"
              value={sugar}
              onChange={edit(setSugar)}
            />
            <NumField
              label="Sobra para perdas"
              unit="%"
              value={waste}
              onChange={setWaste}
              hint="Massa que fica na tigela e na bancada."
            />
          </div>
        </div>
      </Panel>

      <Panel
        title="Ingredientes"
        actions={<CopyButton value={recipe} label="Copiar receita" />}
      >
        <div aria-live="polite">
          {result ? (
            <>
              <StatGrid>
                <Stat label="Farinha" value={g(result.flour)} highlight />
                <Stat label="Água" value={g(result.water)} />
                <Stat label="Sal" value={g(result.salt, 1)} />
                <Stat
                  label={yeastName}
                  value={g(result.yeast, 1)}
                  hint={`ou ${g(result.yeastOther, 1)} de ${otherName}`}
                />
                {result.oil > 0 && (
                  <Stat label="Azeite" value={g(result.oil, 1)} />
                )}
                {result.sugar > 0 && (
                  <Stat label="Açúcar" value={g(result.sugar, 1)} />
                )}
                <Stat label="Massa total" value={g(result.total)} />
              </StatGrid>
              <p className="mt-3 text-sm text-muted">
                Porcentagens de padeiro: tudo é calculado sobre o peso da
                farinha (100%). Soma da fórmula:{' '}
                {formatNumber(result.totalPercent, 1)}%.
              </p>
            </>
          ) : (
            <p className="text-sm text-muted">
              Informe o número de pizzas e o peso por bolinha.
            </p>
          )}
        </div>
        <EstimateNote>
          Os estilos são pontos de partida. A quantidade de fermento depende do
          tempo e da temperatura de fermentação: em geladeira (4 °C) por 24 a 72
          h use menos; em temperatura ambiente quente, menos ainda. A troca seco
          ↔ fresco usa a proporção aproximada de 1 : 3.
        </EstimateNote>
      </Panel>
    </div>
  );
}
