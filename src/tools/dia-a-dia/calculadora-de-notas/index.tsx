import { useEffect, useId, useRef, useState } from 'react';
import { Field, Panel, Stat, StatGrid } from '../../../components/ui';
import { formatNumber, parseNumber } from '../../../lib/format';
import { DEFAULT_SETTINGS, evaluate, type Settings } from './lib';

interface Row {
  id: number;
  name: string;
  grade: string;
  weight: string;
}

const initialRows: Row[] = [
  { id: 1, name: 'Prova 1', grade: '6,5', weight: '1' },
  { id: 2, name: 'Prova 2', grade: '', weight: '1' },
  { id: 3, name: 'Trabalho', grade: '8', weight: '1' },
];

const num = (value: string, fallback: number) => {
  const n = parseNumber(value);
  return Number.isFinite(n) ? n : fallback;
};

export default function CalculadoraDeNotas() {
  const id = useId();
  const [rows, setRows] = useState<Row[]>(initialRows);
  const [passing, setPassing] = useState('7');
  const [finalMinimum, setFinalMinimum] = useState('0');
  const [finalTarget, setFinalTarget] = useState('5');
  const [averageWeight, setAverageWeight] = useState('1');
  const [finalWeight, setFinalWeight] = useState('1');
  const nextId = useRef(initialRows.length + 1);
  const lastAdded = useRef<number | null>(null);

  useEffect(() => {
    if (lastAdded.current === null) return;
    document.getElementById(`${id}-name-${lastAdded.current}`)?.focus();
    lastAdded.current = null;
  });

  const update = (rowId: number, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.id === rowId ? { ...r, ...patch } : r)));
  const add = () => {
    const newId = nextId.current++;
    lastAdded.current = newId;
    setRows((rs) => [
      ...rs,
      { id: newId, name: `Avaliação ${rs.length + 1}`, grade: '', weight: '1' },
    ]);
  };

  const settings: Settings = {
    ...DEFAULT_SETTINGS,
    passing: num(passing, 7),
    finalMinimum: num(finalMinimum, 0),
    finalTarget: num(finalTarget, 5),
    averageWeight: num(averageWeight, 1),
    finalWeight: num(finalWeight, 1),
  };
  const r = evaluate(
    rows.map((row) => ({
      grade: parseNumber(row.grade),
      weight: parseNumber(row.weight),
    })),
    settings,
  );
  const fmt = (n: number) => formatNumber(n, 2);
  const pm = settings.averageWeight;
  const pf = settings.finalWeight;
  const formula =
    pm === pf
      ? `(média + final) ÷ 2 ≥ ${fmt(settings.finalTarget)}`
      : `(média × ${fmt(pm)} + final × ${fmt(pf)}) ÷ ${fmt(pm + pf)} ≥ ${fmt(settings.finalTarget)}`;

  return (
    <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
      <div className="flex flex-col gap-4">
        <Panel title="Avaliações">
          <ul className="flex flex-col gap-3">
            {rows.map((row, index) => {
              const g = parseNumber(row.grade);
              const badGrade = row.grade !== '' && !(g >= 0 && g <= 10);
              return (
                <li
                  key={row.id}
                  className="grid grid-cols-[1fr_5rem_4.5rem_auto] items-end gap-2"
                >
                  <Field label="Avaliação" htmlFor={`${id}-name-${row.id}`}>
                    <input
                      id={`${id}-name-${row.id}`}
                      className="input"
                      value={row.name}
                      onChange={(e) => update(row.id, { name: e.target.value })}
                    />
                  </Field>
                  <Field label="Nota" htmlFor={`${id}-grade-${row.id}`}>
                    <input
                      id={`${id}-grade-${row.id}`}
                      className="input"
                      inputMode="decimal"
                      placeholder="—"
                      value={row.grade}
                      aria-invalid={badGrade}
                      onChange={(e) =>
                        update(row.id, { grade: e.target.value })
                      }
                    />
                  </Field>
                  <Field label="Peso" htmlFor={`${id}-weight-${row.id}`}>
                    <input
                      id={`${id}-weight-${row.id}`}
                      className="input"
                      inputMode="decimal"
                      value={row.weight}
                      onChange={(e) =>
                        update(row.id, { weight: e.target.value })
                      }
                    />
                  </Field>
                  <button
                    type="button"
                    className="btn btn-ghost !px-3"
                    disabled={rows.length === 1}
                    onClick={() =>
                      setRows((rs) => rs.filter((x) => x.id !== row.id))
                    }
                    aria-label={`Remover ${row.name || `avaliação ${index + 1}`}`}
                  >
                    ×
                  </button>
                </li>
              );
            })}
          </ul>
          <button type="button" className="btn btn-ghost mt-4" onClick={add}>
            + Adicionar avaliação
          </button>
          <p className="mt-3 text-xs text-muted">
            Notas de 0 a 10. Deixe a nota em branco se ela ainda não saiu: a
            ferramenta calcula quanto você precisa tirar. Para média simples,
            use peso 1 em tudo.
          </p>
        </Panel>

        <Panel title="Regras da sua escola">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Field label="Média para passar" htmlFor={`${id}-pass`}>
              <input
                id={`${id}-pass`}
                className="input"
                inputMode="decimal"
                value={passing}
                onChange={(e) => setPassing(e.target.value)}
              />
            </Field>
            <Field
              label="Mínimo para final"
              htmlFor={`${id}-min`}
              hint="0 = sempre pode"
            >
              <input
                id={`${id}-min`}
                className="input"
                inputMode="decimal"
                value={finalMinimum}
                onChange={(e) => setFinalMinimum(e.target.value)}
              />
            </Field>
            <Field label="Média após a final" htmlFor={`${id}-ft`}>
              <input
                id={`${id}-ft`}
                className="input"
                inputMode="decimal"
                value={finalTarget}
                onChange={(e) => setFinalTarget(e.target.value)}
              />
            </Field>
            <Field label="Peso da média" htmlFor={`${id}-pm`}>
              <input
                id={`${id}-pm`}
                className="input"
                inputMode="decimal"
                value={averageWeight}
                onChange={(e) => setAverageWeight(e.target.value)}
              />
            </Field>
            <Field label="Peso da final" htmlFor={`${id}-pf`}>
              <input
                id={`${id}-pf`}
                className="input"
                inputMode="decimal"
                value={finalWeight}
                onChange={(e) => setFinalWeight(e.target.value)}
              />
            </Field>
          </div>
          <p className="mt-3 text-xs text-muted">
            Regra da final: {formula}. Exemplos comuns: pesos 1 e 1 com alvo 5,
            ou peso 6 para a média e 4 para a final.
          </p>
        </Panel>
      </div>

      <Panel title="Resultado">
        <div aria-live="polite" className="flex flex-col gap-4">
          <StatGrid>
            <Stat label="Média atual" value={fmt(r.average)} highlight />
            {r.status === 'parcial' && (
              <Stat
                label="Garantida"
                value={fmt(r.guaranteed)}
                hint="se zerar o que falta"
              />
            )}
          </StatGrid>
          <StatusMessage
            status={r.status}
            neededPending={r.neededPending}
            neededFinal={r.neededFinal}
            passing={settings.passing}
            finalMinimum={settings.finalMinimum}
          />
        </div>
      </Panel>
    </div>
  );
}

function StatusMessage({
  status,
  neededPending,
  neededFinal,
  passing,
  finalMinimum,
}: {
  status: ReturnType<typeof evaluate>['status'];
  neededPending: number;
  neededFinal: number;
  passing: number;
  finalMinimum: number;
}) {
  const fmt = (n: number) => formatNumber(n, 2);
  const box = 'rounded-xl border p-4 text-sm';
  switch (status) {
    case 'vazio':
      return <p className="text-sm text-muted">Lance pelo menos uma nota.</p>;
    case 'aprovado':
      return (
        <p className={`${box} border-green/40 bg-green/10 text-green`}>
          Aprovado direto: média igual ou acima de {fmt(passing)}.
        </p>
      );
    case 'reprovado':
      return (
        <p className={`${box} border-danger/40 bg-danger/10 text-danger`}>
          Média abaixo de {fmt(finalMinimum)}: sem direito à prova final.
        </p>
      );
    case 'final':
      return (
        <div className={`${box} border-amber/40 bg-amber/10`}>
          <p className="font-bold text-amber">Vai para a final.</p>
          <p className="mt-1">
            {neededFinal > 10 ? (
              <>
                Seria preciso <strong>{fmt(neededFinal)}</strong> na final,
                acima de 10.
              </>
            ) : (
              <>
                Você precisa tirar pelo menos{' '}
                <strong className="text-lg">
                  {fmt(Math.max(0, neededFinal))}
                </strong>{' '}
                na prova final.
              </>
            )}
          </p>
        </div>
      );
    case 'parcial':
      return (
        <div className={`${box} border-line bg-bg`}>
          {neededPending <= 0 ? (
            <p className="text-green">
              Média {fmt(passing)} já garantida, mesmo zerando o que falta.
            </p>
          ) : neededPending > 10 ? (
            <p>
              Não dá mais para passar direto (precisaria de {fmt(neededPending)}{' '}
              nas avaliações que faltam). Ainda pode haver a prova final.
            </p>
          ) : (
            <p>
              Para fechar com média {fmt(passing)}, você precisa de média{' '}
              <strong className="gradient-text text-lg">
                {fmt(neededPending)}
              </strong>{' '}
              nas avaliações que faltam.
            </p>
          )}
        </div>
      );
  }
}
