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
import { num } from '../_shared/b-num';
import { panArea, type Shape, scaleRecipe } from './lib';

interface PanState {
  shape: Shape;
  a: string;
  b: string;
  hole: string;
}

const SHAPES: { value: Shape; label: string }[] = [
  { value: 'redonda', label: 'Redonda' },
  { value: 'quadrada', label: 'Quadrada' },
  { value: 'retangular', label: 'Retangular' },
];

function PanEditor({
  title,
  pan,
  setPan,
  area,
}: {
  title: string;
  pan: PanState;
  setPan: (p: PanState) => void;
  area: number;
}) {
  const set = (patch: Partial<PanState>) => setPan({ ...pan, ...patch });
  return (
    <Panel title={title}>
      <div className="flex flex-col gap-3">
        <Segmented<Shape>
          label={`Formato da ${title.toLowerCase()}`}
          value={pan.shape}
          onChange={(shape) => set({ shape })}
          options={SHAPES}
        />
        <div className="grid grid-cols-2 gap-3">
          {pan.shape === 'redonda' && (
            <NumField
              label="Diâmetro"
              unit="cm"
              value={pan.a}
              onChange={(a) => set({ a })}
            />
          )}
          {pan.shape === 'quadrada' && (
            <NumField
              label="Lado"
              unit="cm"
              value={pan.a}
              onChange={(a) => set({ a })}
            />
          )}
          {pan.shape === 'retangular' && (
            <>
              <NumField
                label="Largura"
                unit="cm"
                value={pan.a}
                onChange={(a) => set({ a })}
              />
              <NumField
                label="Comprimento"
                unit="cm"
                value={pan.b}
                onChange={(b) => set({ b })}
              />
            </>
          )}
          <NumField
            label="Furo central (opcional)"
            unit="cm"
            value={pan.hole}
            onChange={(hole) => set({ hole })}
            hint="Diâmetro do tubo de forma de pudim."
          />
        </div>
        <p className="text-sm text-muted">
          Área do fundo:{' '}
          <strong className="text-text">
            {Number.isFinite(area) ? `${formatNumber(area, 0)} cm²` : '—'}
          </strong>
        </p>
      </div>
    </Panel>
  );
}

const toPan = (p: PanState) => ({
  shape: p.shape,
  a: num(p.a, Number.NaN),
  b: num(p.b, Number.NaN),
  hole: num(p.hole, 0),
});

export default function ConversorDeFormas() {
  const id = useId();
  const [from, setFrom] = useState<PanState>({
    shape: 'redonda',
    a: '24',
    b: '',
    hole: '',
  });
  const [to, setTo] = useState<PanState>({
    shape: 'retangular',
    a: '20',
    b: '30',
    hole: '',
  });
  const [recipe, setRecipe] = useState(
    '240 g farinha de trigo\n200 g açúcar\n3 ovos\n120 mL leite\n100 g manteiga\n10 g fermento químico',
  );

  const areaFrom = panArea(toPan(from));
  const areaTo = panArea(toPan(to));
  const factor = areaTo / areaFrom;
  const ok = Number.isFinite(factor) && factor > 0;
  const scaled = ok ? scaleRecipe(recipe, factor) : '';

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-2">
        <PanEditor
          title="Forma da receita"
          pan={from}
          setPan={setFrom}
          area={areaFrom}
        />
        <PanEditor title="Sua forma" pan={to} setPan={setTo} area={areaTo} />
      </div>

      <Panel title="Fator">
        <div aria-live="polite">
          <StatGrid>
            <Stat
              label="Multiplique por"
              value={ok ? `× ${formatNumber(factor, 2)}` : '—'}
              highlight
            />
            <Stat
              label="Variação"
              value={
                ok
                  ? `${factor >= 1 ? '+' : ''}${formatNumber((factor - 1) * 100, 0)}%`
                  : '—'
              }
            />
          </StatGrid>
        </div>
      </Panel>

      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Receita original">
          <Field
            label="Ingredientes, um por linha"
            htmlFor={`${id}-receita`}
            hint="Comece a linha pela quantidade: 200 g farinha, 1/2 colher de sal, 3 ovos."
          >
            <textarea
              id={`${id}-receita`}
              className="input"
              value={recipe}
              onChange={(e) => setRecipe(e.target.value)}
            />
          </Field>
        </Panel>
        <Panel
          title="Receita ajustada"
          actions={<CopyButton value={scaled} label="Copiar" />}
        >
          <pre
            aria-live="polite"
            className="min-h-40 whitespace-pre-wrap rounded-xl border border-line bg-bg p-3 font-sans text-sm"
          >
            {scaled || 'Preencha as medidas das duas formas.'}
          </pre>
        </Panel>
      </div>

      <EstimateNote>
        O cálculo considera a mesma altura de massa nas duas formas. Ovos
        fracionados: bata e pese (um ovo médio tem cerca de 50 g sem casca).
        Forma maior e mais rasa assa mais rápido; forma menor e mais funda pede
        mais tempo e forno um pouco mais baixo. Fique de olho a partir de 2/3 do
        tempo original.
      </EstimateNote>
    </div>
  );
}
