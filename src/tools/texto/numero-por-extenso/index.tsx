import { useId, useState } from 'react';
import { CopyButton, Field, Panel, Segmented } from '../../../components/ui';
import {
  capitalize,
  currencyToWords,
  type DecimalStyle,
  type Gender,
  numberToWords,
  ordinalToWords,
  parseInput,
} from './lib';

type Mode = 'numero' | 'moeda' | 'ordinal';

const EXAMPLES: Record<Mode, string[]> = {
  numero: ['101', '1.100', '2.500.000', '3,14'],
  moeda: ['1,50', '0,05', '1.234,56', '1.000.000'],
  ordinal: ['1', '23', '100', '2004'],
};

export default function NumeroPorExtenso() {
  const id = useId();
  const [mode, setMode] = useState<Mode>('numero');
  const [value, setValue] = useState('1.234,56');
  const [gender, setGender] = useState<Gender>('m');
  const [decimalStyle, setDecimalStyle] = useState<DecimalStyle>('virgula');
  const [upperFirst, setUpperFirst] = useState(false);

  const empty = value.trim() === '';
  const result =
    mode === 'moeda'
      ? currencyToWords(value)
      : mode === 'ordinal'
        ? ordinalToWords(value, gender)
        : numberToWords(value, { gender, decimalStyle });
  const text = result.ok
    ? upperFirst
      ? capitalize(result.text)
      : result.text
    : '';
  const parsed = parseInput(value);
  const hasDecimals = Boolean(parsed?.frac.replace(/0+$/, ''));

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Número">
        <div className="flex flex-col gap-4">
          <Segmented
            label="O que escrever"
            value={mode}
            onChange={setMode}
            options={[
              { value: 'numero', label: 'Número' },
              { value: 'moeda', label: 'Reais (R$)' },
              { value: 'ordinal', label: 'Ordinal' },
            ]}
          />
          <Field
            label={mode === 'moeda' ? 'Valor em reais' : 'Número'}
            htmlFor={`${id}-valor`}
            hint="Aceita 1.234,56 (padrão brasileiro) ou 1234.56. Até decilhões."
          >
            <div className="relative">
              {mode === 'moeda' && (
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted">
                  R$
                </span>
              )}
              <input
                id={`${id}-valor`}
                className={`input font-mono text-lg ${mode === 'moeda' ? 'pl-10' : ''}`}
                inputMode="decimal"
                autoComplete="off"
                value={value}
                onChange={(e) => setValue(e.target.value)}
              />
            </div>
          </Field>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted">Exemplos:</span>
            {EXAMPLES[mode].map((example) => (
              <button
                key={example}
                type="button"
                className="btn btn-ghost !min-h-8 !px-3 text-sm font-medium"
                onClick={() => setValue(example)}
              >
                {example}
              </button>
            ))}
          </div>

          {mode !== 'moeda' && (
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">Gênero</span>
              <Segmented
                label="Gênero"
                value={gender}
                onChange={setGender}
                options={[
                  { value: 'm', label: 'Masculino (dois, primeiro)' },
                  { value: 'f', label: 'Feminino (duas, primeira)' },
                ]}
              />
            </div>
          )}

          {mode === 'numero' && (
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">Casas decimais</span>
              <Segmented
                label="Casas decimais"
                value={decimalStyle}
                onChange={setDecimalStyle}
                options={[
                  { value: 'virgula', label: 'três vírgula catorze' },
                  {
                    value: 'fracao',
                    label: 'três inteiros e catorze centésimos',
                  },
                ]}
              />
            </div>
          )}

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={upperFirst}
              onChange={(e) => setUpperFirst(e.target.checked)}
            />
            Começar com letra maiúscula
          </label>
        </div>
      </Panel>

      <Panel title="Por extenso" actions={<CopyButton value={text} />}>
        <div aria-live="polite" className="min-h-24">
          {empty ? (
            <p className="text-muted">Digite um número para ver por extenso.</p>
          ) : result.ok ? (
            <p className="font-title text-xl leading-relaxed font-semibold sm:text-2xl">
              {text}
            </p>
          ) : (
            <p className="text-danger" role="alert">
              {result.error}
            </p>
          )}
        </div>
        {mode === 'moeda' && hasDecimals && (parsed?.frac.length ?? 0) > 2 && (
          <p className="mt-3 text-xs text-muted">
            Valores com mais de duas casas são arredondados para o centavo.
          </p>
        )}
        <div className="mt-6 border-t border-line pt-4 text-sm text-muted">
          <p className="mb-2 font-medium text-text">Regras usadas</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>“cem” sozinho, “cento” quando vem algo depois (cento e um).</li>
            <li>
              “mil” sem “um” na frente; “e” antes da última classe quando ela é
              menor que cem ou uma centena redonda (mil e duzentos, mil cento e
              um).
            </li>
            <li>
              “um milhão de reais”, mas “um milhão e quinhentos mil reais”.
            </li>
          </ul>
        </div>
      </Panel>
    </div>
  );
}
