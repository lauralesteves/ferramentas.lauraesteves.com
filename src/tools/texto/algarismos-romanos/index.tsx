import { useId, useState } from 'react';
import { CopyButton, Field, Panel } from '../../../components/ui';
import { formatNumber } from '../../../lib/format';
import { convert } from './lib';

const SYMBOLS: [string, number][] = [
  ['I', 1],
  ['V', 5],
  ['X', 10],
  ['L', 50],
  ['C', 100],
  ['D', 500],
  ['M', 1000],
];

export default function AlgarismosRomanos() {
  const id = useId();
  const [value, setValue] = useState('2026');
  const result = convert(value);
  const output =
    result.direction === 'toRoman'
      ? result.roman
      : result.direction === 'fromRoman'
        ? String(result.value)
        : '';

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Converter">
        <Field
          label="Número arábico ou romano"
          htmlFor={`${id}-valor`}
          hint="Digite 1994 para ver MCMXCIV, ou MCMXCIV para ver 1994. A direção é detectada sozinha."
        >
          <input
            id={`${id}-valor`}
            className="input font-mono text-lg uppercase"
            autoComplete="off"
            spellCheck={false}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        </Field>

        <div
          className="mt-4 rounded-xl border border-line bg-bg p-4"
          aria-live="polite"
        >
          {result.direction === 'empty' && (
            <p className="text-muted">Digite um número para converter.</p>
          )}
          {result.direction === 'error' && (
            <div role="alert">
              <p className="text-danger">{result.error}</p>
              {result.suggestion && (
                <p className="mt-2 text-sm">
                  Você quis dizer{' '}
                  <button
                    type="button"
                    className="link font-mono font-bold"
                    onClick={() => setValue(result.suggestion?.roman ?? '')}
                  >
                    {result.suggestion.roman}
                  </button>{' '}
                  ({formatNumber(result.suggestion.value)})?
                </p>
              )}
            </div>
          )}
          {(result.direction === 'toRoman' ||
            result.direction === 'fromRoman') && (
            <>
              <p className="text-xs tracking-wide text-muted uppercase">
                {result.direction === 'toRoman' ? 'Em romanos' : 'Em arábicos'}
              </p>
              <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
                <p className="font-title text-3xl font-bold break-all gradient-text sm:text-4xl">
                  {result.direction === 'toRoman'
                    ? result.roman
                    : formatNumber(result.value)}
                </p>
                <CopyButton value={output} />
              </div>
              {result.value > 3999 && (
                <p className="mt-2 text-xs text-muted">
                  Acima de 3.999 usa-se o vínculo: a barra sobre as letras
                  multiplica o valor por mil.
                </p>
              )}
            </>
          )}
        </div>

        {(result.direction === 'toRoman' ||
          result.direction === 'fromRoman') && (
          <div className="mt-4">
            <p className="mb-2 text-sm font-medium">Como se forma</p>
            <ul className="flex flex-wrap gap-2">
              {result.parts.map((part, i) => (
                <li
                  // biome-ignore lint/suspicious/noArrayIndexKey: peças podem se repetir
                  key={i}
                  className="flex flex-col items-center rounded-lg border border-line bg-surface-2 px-3 py-1.5"
                >
                  <span className="font-mono font-bold text-cyan">
                    {part.symbol}
                  </span>
                  <span className="text-xs text-muted">
                    {formatNumber(part.value)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Panel>

      <Panel title="Referência">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Valor de cada algarismo romano</caption>
          <thead className="text-muted">
            <tr>
              <th scope="col" className="py-1 font-medium">
                Símbolo
              </th>
              <th scope="col" className="py-1 font-medium">
                Valor
              </th>
            </tr>
          </thead>
          <tbody>
            {SYMBOLS.map(([s, v]) => (
              <tr key={s} className="border-t border-line">
                <td className="py-1.5 font-mono font-bold text-cyan">{s}</td>
                <td className="py-1.5">{formatNumber(v)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-muted">
          <li>Letra menor antes de uma maior subtrai: IV = 4, XC = 90.</li>
          <li>
            Só I, X e C subtraem, e só das duas letras seguintes (I de V e X; X
            de L e C; C de D e M).
          </li>
          <li>
            Nenhuma letra se repete mais de três vezes seguidas: 4 é IV, não
            IIII.
          </li>
          <li>Não existe zero nem números negativos.</li>
        </ul>
      </Panel>
    </div>
  );
}
