import { useId, useState } from 'react';
import {
  Field,
  Panel,
  Segmented,
  Stat,
  StatGrid,
} from '../../../components/ui';
import { formatCurrency, formatNumber, parseNumber } from '../../../lib/format';
import { formatMinutes } from '../_shared/a-tempo';
import {
  averageDepth,
  chlorineGrams,
  fillMinutes,
  isValid,
  type PoolInput,
  type Shape,
  surfaceArea,
  volumeM3,
} from './lib';

type DepthMode = 'constante' | 'variavel';

const PRODUCTS = [
  {
    id: 'calcio',
    label: 'Cloro granulado (hipoclorito de cálcio, 65%)',
    pct: 65,
  },
  { id: 'dicloro', label: 'Dicloro estabilizado (≈ 56%)', pct: 56 },
  { id: 'tricloro', label: 'Tricloro em pastilha/granulado (≈ 90%)', pct: 90 },
];

export default function VolumeDePiscina() {
  const id = useId();
  const [shape, setShape] = useState<Shape>('retangular');
  const [length, setLength] = useState('8');
  const [width, setWidth] = useState('4');
  const [depthMode, setDepthMode] = useState<DepthMode>('variavel');
  const [shallow, setShallow] = useState('1,2');
  const [deep, setDeep] = useState('1,8');
  const [flow, setFlow] = useState('15');
  const [tariff, setTariff] = useState('');
  const [ppm, setPpm] = useState('2');
  const [product, setProduct] = useState(PRODUCTS[0].id);

  const shallowM = parseNumber(shallow);
  const input: PoolInput = {
    shape,
    length: parseNumber(length),
    width: parseNumber(width),
    shallow: shallowM,
    deep: depthMode === 'constante' ? shallowM : parseNumber(deep),
  };
  const ok = isValid(input);
  const m3 = volumeM3(input);
  const liters = m3 * 1000;
  const minutes = fillMinutes(liters, parseNumber(flow));
  const cost = m3 * parseNumber(tariff);
  const prod = PRODUCTS.find((p) => p.id === product) ?? PRODUCTS[0];
  const grams = chlorineGrams(liters, parseNumber(ppm), prod.pct);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Medidas da piscina">
        <div className="flex flex-col gap-4">
          <Segmented
            label="Formato"
            value={shape}
            onChange={setShape}
            options={[
              { value: 'retangular', label: 'Retangular' },
              { value: 'redonda', label: 'Redonda' },
              { value: 'oval', label: 'Oval' },
            ]}
          />
          <div className="grid grid-cols-2 gap-3">
            <Field
              label={shape === 'redonda' ? 'Diâmetro (m)' : 'Comprimento (m)'}
              htmlFor={`${id}-len`}
            >
              <input
                id={`${id}-len`}
                className="input"
                inputMode="decimal"
                value={length}
                onChange={(e) => setLength(e.target.value)}
              />
            </Field>
            {shape !== 'redonda' && (
              <Field label="Largura (m)" htmlFor={`${id}-wid`}>
                <input
                  id={`${id}-wid`}
                  className="input"
                  inputMode="decimal"
                  value={width}
                  onChange={(e) => setWidth(e.target.value)}
                />
              </Field>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm text-muted">Profundidade</span>
            <Segmented
              label="Profundidade"
              value={depthMode}
              onChange={setDepthMode}
              options={[
                { value: 'constante', label: 'Igual em toda a piscina' },
                { value: 'variavel', label: 'Rasa e funda' },
              ]}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field
              label={
                depthMode === 'constante'
                  ? 'Profundidade da água (m)'
                  : 'Lado raso (m)'
              }
              htmlFor={`${id}-shallow`}
            >
              <input
                id={`${id}-shallow`}
                className="input"
                inputMode="decimal"
                value={shallow}
                onChange={(e) => setShallow(e.target.value)}
              />
            </Field>
            {depthMode === 'variavel' && (
              <Field label="Lado fundo (m)" htmlFor={`${id}-deep`}>
                <input
                  id={`${id}-deep`}
                  className="input"
                  inputMode="decimal"
                  value={deep}
                  onChange={(e) => setDeep(e.target.value)}
                />
              </Field>
            )}
          </div>
          <p className="text-xs text-muted">
            Meça a profundidade da água, não até a borda. Com rasa e funda, a
            conta usa a média das duas (fundo em rampa contínua).
          </p>
          <div className="grid grid-cols-2 gap-3">
            <Field
              label="Vazão para encher (L/min)"
              htmlFor={`${id}-flow`}
              hint="Mangueira de casa: 10 a 20 L/min."
            >
              <input
                id={`${id}-flow`}
                className="input"
                inputMode="decimal"
                value={flow}
                onChange={(e) => setFlow(e.target.value)}
              />
            </Field>
            <Field
              label="Tarifa de água (R$/m³)"
              htmlFor={`${id}-tariff`}
              hint="Opcional, veja na sua conta."
            >
              <input
                id={`${id}-tariff`}
                className="input"
                inputMode="decimal"
                placeholder="Ex.: 8,50"
                value={tariff}
                onChange={(e) => setTariff(e.target.value)}
              />
            </Field>
          </div>
        </div>
      </Panel>

      <div className="flex flex-col gap-4">
        <Panel title="Volume">
          <div aria-live="polite">
            {ok ? (
              <StatGrid>
                <Stat
                  label="Litros"
                  value={`${formatNumber(liters, 0)} L`}
                  highlight
                />
                <Stat
                  label="Metros cúbicos"
                  value={`${formatNumber(m3, 2)} m³`}
                />
                <Stat
                  label="Área da água"
                  value={`${formatNumber(surfaceArea(input), 2)} m²`}
                />
                <Stat
                  label="Profundidade média"
                  value={`${formatNumber(averageDepth(input), 2)} m`}
                />
                <Stat
                  label="Tempo para encher"
                  value={formatMinutes(minutes)}
                  hint={
                    Number.isFinite(minutes)
                      ? `a ${formatNumber(parseNumber(flow), 1)} L/min`
                      : 'informe a vazão'
                  }
                />
                {Number.isFinite(cost) && (
                  <Stat label="Custo da água" value={formatCurrency(cost)} />
                )}
              </StatGrid>
            ) : (
              <p className="text-sm text-muted">
                Preencha as medidas com valores maiores que zero.
              </p>
            )}
          </div>
        </Panel>

        <Panel title="Dosagem de cloro (bônus)">
          <div className="grid gap-3 sm:grid-cols-[1fr_7rem]">
            <Field label="Produto" htmlFor={`${id}-prod`}>
              <select
                id={`${id}-prod`}
                className="input"
                value={product}
                onChange={(e) => setProduct(e.target.value)}
              >
                {PRODUCTS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Elevar em (ppm)" htmlFor={`${id}-ppm`}>
              <input
                id={`${id}-ppm`}
                className="input"
                inputMode="decimal"
                value={ppm}
                onChange={(e) => setPpm(e.target.value)}
              />
            </Field>
          </div>
          <p className="mt-3 text-sm" aria-live="polite">
            {ok && Number.isFinite(grams) && grams > 0 ? (
              <>
                Aproximadamente{' '}
                <strong className="gradient-text text-lg">
                  {grams >= 1000
                    ? `${formatNumber(grams / 1000, 2)} kg`
                    : `${formatNumber(grams, 0)} g`}
                </strong>{' '}
                de produto.
              </>
            ) : (
              <span className="text-muted">Informe o aumento desejado.</span>
            )}
          </p>
          <p className="mt-3 text-xs text-muted">
            Estimativa: 1 ppm = 1 g de cloro ativo por 1.000 L. Cloro livre
            recomendado: 1 a 3 ppm, com pH entre 7,2 e 7,6. Meça com um kit de
            teste e siga sempre a dosagem do rótulo do fabricante, que prevalece
            sobre esta conta.
          </p>
        </Panel>
      </div>
    </div>
  );
}
