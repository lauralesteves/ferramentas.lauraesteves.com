import { useCallback, useEffect, useId, useState } from 'react';
import {
  CopyButton,
  Field,
  Panel,
  Stat,
  StatGrid,
} from '../../../components/ui';
import { formatNumber } from '../../../lib/format';
import { Check } from '../_shared/a-ui';
import {
  crackTime,
  entropyBits,
  generatePassword,
  type PasswordOptions,
  poolSize,
  type SetName,
  strength,
} from './lib';

const SET_LABELS: Record<SetName, string> = {
  lower: 'Minúsculas (a-z)',
  upper: 'Maiúsculas (A-Z)',
  digits: 'Números (0-9)',
  symbols: 'Símbolos (!@#$…)',
};

const TONE: Record<string, string> = {
  danger: 'bg-danger',
  amber: 'bg-amber',
  green: 'bg-green',
  cyan: 'bg-cyan',
};

export default function GeradorDeSenhas() {
  const id = useId();
  const [options, setOptions] = useState<PasswordOptions>({
    length: 20,
    sets: { lower: true, upper: true, digits: true, symbols: true },
    excludeAmbiguous: false,
    exclude: '',
  });
  const [count, setCount] = useState(5);
  const [passwords, setPasswords] = useState<string[]>([]);

  const generate = useCallback(() => {
    setPasswords(
      Array.from({ length: count }, () => generatePassword(options)),
    );
  }, [options, count]);

  useEffect(generate, [generate]);

  const pool = poolSize(options);
  const bits = entropyBits(options.length, pool);
  const level = strength(bits);
  const set = (patch: Partial<PasswordOptions>) =>
    setOptions((o) => ({ ...o, ...patch }));
  const noSets = pool === 0;

  return (
    <div className="grid gap-4 lg:grid-cols-[2fr_3fr]">
      <Panel title="Opções">
        <div className="flex flex-col gap-4">
          <Field
            label={`Tamanho: ${options.length} caracteres`}
            htmlFor={`${id}-len`}
          >
            <div className="flex items-center gap-3">
              <input
                id={`${id}-len`}
                type="range"
                min={4}
                max={128}
                value={options.length}
                onChange={(e) => set({ length: Number(e.target.value) })}
                className="flex-1"
              />
              <input
                type="number"
                aria-label="Tamanho em caracteres"
                className="input !w-20"
                min={4}
                max={128}
                value={options.length}
                onChange={(e) =>
                  set({
                    length: Math.min(
                      128,
                      Math.max(4, Number(e.target.value) || 4),
                    ),
                  })
                }
              />
            </div>
          </Field>
          <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
            <legend className="mb-2 text-sm font-medium">
              Caracteres permitidos
            </legend>
            {(Object.keys(SET_LABELS) as SetName[]).map((name) => (
              <Check
                key={name}
                label={SET_LABELS[name]}
                checked={options.sets[name]}
                onChange={(v) => set({ sets: { ...options.sets, [name]: v } })}
              />
            ))}
            <Check
              label="Evitar ambíguos (I, l, 1, O, 0…)"
              checked={options.excludeAmbiguous}
              onChange={(v) => set({ excludeAmbiguous: v })}
            />
          </fieldset>
          <Field
            label="Nunca usar estes caracteres"
            htmlFor={`${id}-ex`}
            hint="Útil quando um sistema não aceita certos símbolos."
          >
            <input
              id={`${id}-ex`}
              className="input font-mono"
              value={options.exclude}
              onChange={(e) => set({ exclude: e.target.value })}
              placeholder="ex.: <>&"
            />
          </Field>
          <Field label="Quantidade de senhas" htmlFor={`${id}-qtd`}>
            <input
              id={`${id}-qtd`}
              type="number"
              className="input"
              min={1}
              max={50}
              value={count}
              onChange={(e) =>
                setCount(Math.min(50, Math.max(1, Number(e.target.value) || 1)))
              }
            />
          </Field>
        </div>
      </Panel>

      <div className="flex flex-col gap-4">
        <Panel
          title="Senhas"
          actions={
            <>
              <CopyButton value={passwords.join('\n')} label="Copiar todas" />
              <button
                type="button"
                className="btn btn-primary !min-h-9 text-sm"
                onClick={generate}
                disabled={noSets}
              >
                Gerar novas
              </button>
            </>
          }
        >
          {noSets ? (
            <p className="text-danger" role="alert">
              Marque pelo menos um tipo de caractere.
            </p>
          ) : (
            <ul
              className="m-0 flex list-none flex-col gap-2 p-0"
              aria-live="polite"
            >
              {passwords.map((p, i) => (
                <li
                  // biome-ignore lint/suspicious/noArrayIndexKey: lista regenerada inteira
                  key={i}
                  className="flex items-center gap-2 rounded-xl border border-line bg-bg px-3 py-2"
                >
                  <code className="min-w-0 flex-1 break-all font-mono text-sm">
                    {p}
                  </code>
                  <CopyButton value={p} />
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Força">
          <div aria-live="polite">
            <div
              className="mb-3 flex gap-1"
              role="img"
              aria-label={`Força: ${level.label}`}
            >
              {[0, 1, 2, 3, 4].map((n) => (
                <span
                  key={n}
                  className={`h-2 flex-1 rounded-full ${n <= level.level && !noSets ? TONE[level.tone] : 'bg-surface-2'}`}
                />
              ))}
            </div>
            <StatGrid>
              <Stat
                label="Força"
                value={noSets ? '—' : level.label}
                highlight
              />
              <Stat
                label="Entropia"
                value={`${formatNumber(bits, 1)} bits`}
                hint={`${formatNumber(pool, 0)} caracteres possíveis`}
              />
              <Stat
                label="Tempo para quebrar"
                value={noSets ? '—' : crackTime(bits)}
                hint="A 10 bilhões de tentativas por segundo"
              />
            </StatGrid>
            <p className="mt-3 text-xs text-muted">
              Geradas com <code>crypto.getRandomValues</code>, sem viés de
              módulo. A entropia considera tamanho × log₂(caracteres possíveis).
            </p>
          </div>
        </Panel>
      </div>
    </div>
  );
}
