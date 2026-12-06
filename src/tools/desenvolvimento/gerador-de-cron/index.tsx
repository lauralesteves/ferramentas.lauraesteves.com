import { useEffect, useId, useMemo, useState } from 'react';
import { CopyButton, Field, Panel, Segmented } from '../../../components/ui';
import { Notice } from '../_shared/a-ui';
import { describeCron } from './describe';
import {
  type BuilderField,
  type BuilderMode,
  builderToField,
  DAYS_PT,
  FIELDS,
  type FieldSpec,
  fieldToBuilder,
  MONTHS_PT,
  nextRuns,
  normalizeCron,
  PRESETS,
  parseCron,
} from './lib';

const MODES: { value: BuilderMode; label: string }[] = [
  { value: 'todos', label: 'Todos' },
  { value: 'cada', label: 'A cada' },
  { value: 'lista', label: 'Específicos' },
  { value: 'intervalo', label: 'Intervalo' },
  { value: 'personalizado', label: 'Texto' },
];

const valueLabel = (spec: FieldSpec, n: number) =>
  spec.name === 'month'
    ? MONTHS_PT[n - 1]
    : spec.name === 'dow'
      ? DAYS_PT[n]
      : String(n).padStart(
          spec.name === 'minute' || spec.name === 'hour' ? 2 : 1,
          '0',
        );

const runFmt = (utc: boolean) =>
  new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: utc ? 'UTC' : undefined,
  });

function FieldEditor({
  spec,
  text,
  onChange,
}: {
  spec: FieldSpec;
  text: string;
  onChange: (text: string) => void;
}) {
  const id = useId();
  const parsed = fieldToBuilder(text, spec);
  const [draft, setDraft] = useState<BuilderField>(parsed);
  // Mantém o rascunho em sincronia quando a expressão muda por fora.
  useEffect(() => {
    setDraft((d) =>
      builderToField(d) === text ? d : fieldToBuilder(text, spec),
    );
  }, [text, spec]);

  const update = (patch: Partial<BuilderField>) => {
    const next = { ...draft, ...patch };
    if (patch.mode === 'personalizado') next.custom = text;
    setDraft(next);
    onChange(builderToField(next));
  };
  const options = Array.from(
    { length: spec.max - spec.min + 1 },
    (_, i) => spec.min + i,
  );

  return (
    <fieldset className="m-0 flex flex-col gap-2 rounded-xl border border-line bg-bg p-3">
      <legend className="px-1 text-sm font-bold">
        {spec.label}{' '}
        <code className="font-mono text-xs font-normal text-cyan">{text}</code>
      </legend>
      <Segmented
        label={`Modo do campo ${spec.label}`}
        value={draft.mode}
        options={MODES}
        onChange={(mode) => update({ mode })}
      />
      {draft.mode === 'cada' && (
        <label className="flex items-center gap-2 text-sm">
          A cada
          <input
            type="number"
            className="input !w-24"
            min={1}
            max={spec.max}
            value={draft.step}
            onChange={(e) =>
              update({ step: Math.max(1, Number(e.target.value) || 1) })
            }
          />
          {spec.label.toLowerCase()}
          {draft.step === 1 ? '' : 's'}
        </label>
      )}
      {draft.mode === 'intervalo' && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <label htmlFor={`${id}-de`}>De</label>
          <select
            id={`${id}-de`}
            className="input !w-28"
            value={draft.from}
            onChange={(e) => update({ from: Number(e.target.value) })}
          >
            {options.map((n) => (
              <option key={n} value={n}>
                {valueLabel(spec, n)}
              </option>
            ))}
          </select>
          <label htmlFor={`${id}-ate`}>até</label>
          <select
            id={`${id}-ate`}
            className="input !w-28"
            value={draft.to}
            onChange={(e) => update({ to: Number(e.target.value) })}
          >
            {options.map((n) => (
              <option key={n} value={n}>
                {valueLabel(spec, n)}
              </option>
            ))}
          </select>
        </div>
      )}
      {draft.mode === 'lista' && (
        <div className="flex max-h-40 flex-wrap gap-1 overflow-auto">
          {options.map((n) => {
            const on = draft.list.includes(n);
            return (
              <label
                key={n}
                className={`cursor-pointer rounded-md border px-2 py-0.5 font-mono text-xs has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-cyan ${on ? 'border-cyan text-cyan' : 'border-line text-muted'}`}
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={on}
                  onChange={() =>
                    update({
                      list: on
                        ? draft.list.filter((x) => x !== n)
                        : [...draft.list, n],
                    })
                  }
                />
                {valueLabel(spec, n)}
              </label>
            );
          })}
        </div>
      )}
      {draft.mode === 'personalizado' && (
        <input
          aria-label={`Texto do campo ${spec.label}`}
          className="input font-mono"
          value={draft.custom}
          onChange={(e) => update({ custom: e.target.value })}
          placeholder="ex.: 1-10/2"
        />
      )}
    </fieldset>
  );
}

export default function GeradorDeCron() {
  const id = useId();
  const [expr, setExpr] = useState('0 9 * * 1-5');
  const [utc, setUtc] = useState<'local' | 'utc'>('local');

  const normalized = normalizeCron(expr);
  const parts = normalized.split(' ');
  const result = useMemo(() => {
    try {
      const parsed = parseCron(expr);
      let description = '';
      try {
        description = describeCron(normalizeCron(expr));
      } catch {
        description = '';
      }
      return {
        description,
        runs: nextRuns(parsed, new Date(), 5, utc === 'utc'),
      };
    } catch (error) {
      return { error: (error as Error).message };
    }
  }, [expr, utc]);

  const setPart = (index: number, value: string) => {
    const next = [...parts];
    while (next.length < 5) next.push('*');
    next[index] = value;
    setExpr(next.slice(0, 5).join(' '));
  };

  const fmt = runFmt(utc === 'utc');

  return (
    <div className="flex flex-col gap-4">
      <Panel title="Expressão">
        <div className="flex flex-col gap-3">
          <Field
            label="Expressão cron (minuto hora dia mês dia-da-semana)"
            htmlFor={`${id}-expr`}
          >
            <div className="flex gap-2">
              <input
                id={`${id}-expr`}
                className="input font-mono text-lg"
                value={expr}
                spellCheck={false}
                autoComplete="off"
                onChange={(e) => setExpr(e.target.value)}
                aria-invalid={Boolean(result.error)}
              />
              <CopyButton value={result.error ? '' : normalized} />
            </div>
          </Field>
          <div aria-live="polite">
            {result.error ? (
              <Notice tone="error" title="Expressão inválida">
                {result.error}
              </Notice>
            ) : (
              <p className="font-title text-xl font-bold">
                <span className="gradient-text">{result.description}</span>
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.expr}
                type="button"
                className={`btn btn-ghost !min-h-8 !px-3 text-xs ${normalized === p.expr ? '!border-cyan !text-cyan' : ''}`}
                onClick={() => setExpr(p.expr)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <Panel title="Montar campo a campo">
          {parts.length === 5 ? (
            <div className="grid gap-3 md:grid-cols-2">
              {FIELDS.map((spec, i) => (
                <FieldEditor
                  key={spec.name}
                  spec={spec}
                  text={parts[i]}
                  onChange={(v) => setPart(i, v)}
                />
              ))}
            </div>
          ) : (
            <Notice tone="info">
              Corrija a expressão para 5 campos e o construtor volta.
            </Notice>
          )}
        </Panel>

        <Panel title="Próximas 5 execuções">
          <div className="mb-3">
            <Segmented
              label="Fuso das execuções"
              value={utc}
              options={[
                { value: 'local', label: 'Fuso do navegador' },
                { value: 'utc', label: 'UTC' },
              ]}
              onChange={setUtc}
            />
          </div>
          <ol
            aria-live="polite"
            className="m-0 flex list-decimal flex-col gap-2 pl-5 text-sm"
          >
            {result.runs?.map((d) => (
              <li key={d.getTime()} className="first-letter:uppercase">
                {fmt.format(d)}
              </li>
            ))}
          </ol>
          {result.runs && result.runs.length === 0 && (
            <Notice tone="warn">
              Essa combinação nunca acontece (ex.: 31 de fevereiro).
            </Notice>
          )}
          <p className="mt-3 text-xs text-muted">
            Servidores costumam rodar cron em UTC, e o horário de Brasília fica
            3 horas atrás (9h em UTC são 6h em Brasília). Quando dia do mês e
            dia da semana estão preenchidos, basta um dos dois bater (como no
            cron clássico).
          </p>
        </Panel>
      </div>
    </div>
  );
}
