import { useEffect, useId, useRef, useState } from 'react';
import {
  Field,
  Panel,
  Segmented,
  Stat,
  StatGrid,
} from '../../../components/ui';
import { formatNumber, parseNumber } from '../../../lib/format';
import { computeCr, gradeNeeded, isValidCourse } from './lib';

type Unit = 'horas' | 'creditos';

interface Row {
  id: number;
  name: string;
  grade: string;
  weight: string;
}

const STORAGE_KEY = 'ferramentas:calculadora-de-cr';

const sample: Row[] = [
  { id: 1, name: 'Cálculo I', grade: '7,5', weight: '90' },
  { id: 2, name: 'Programação', grade: '9', weight: '60' },
  { id: 3, name: 'Física I', grade: '5,8', weight: '60' },
];

function load(): { rows: Row[]; unit: Unit } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw) as { rows?: Row[]; unit?: Unit };
      if (Array.isArray(data.rows) && data.rows.length > 0)
        return {
          rows: data.rows.map((r, i) => ({
            id: i + 1,
            name: String(r.name ?? ''),
            grade: String(r.grade ?? ''),
            weight: String(r.weight ?? ''),
          })),
          unit: data.unit === 'creditos' ? 'creditos' : 'horas',
        };
    }
  } catch {
    // Sem armazenamento: começa com o exemplo.
  }
  return { rows: sample, unit: 'horas' };
}

export default function CalculadoraDeCr() {
  const id = useId();
  const [initial] = useState(load);
  const [rows, setRows] = useState<Row[]>(initial.rows);
  const [unit, setUnit] = useState<Unit>(initial.unit);
  const [passing, setPassing] = useState('5');
  const [target, setTarget] = useState('');
  const [nextWeight, setNextWeight] = useState('');
  const nextId = useRef(Math.max(0, ...initial.rows.map((r) => r.id)) + 1);
  const lastAdded = useRef<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ rows, unit }));
    } catch {
      // Ignora navegação privada sem armazenamento.
    }
  }, [rows, unit]);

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
    setRows((rs) => [...rs, { id: newId, name: '', grade: '', weight: '' }]);
  };
  const remove = (rowId: number) =>
    setRows((rs) => rs.filter((r) => r.id !== rowId));
  const clear = () => {
    const newId = nextId.current++;
    setRows([{ id: newId, name: '', grade: '', weight: '' }]);
  };

  const passingGrade = parseNumber(passing);
  const result = computeCr(
    rows.map((r) => ({
      grade: parseNumber(r.grade),
      weight: parseNumber(r.weight),
    })),
    Number.isFinite(passingGrade) ? passingGrade : 5,
  );
  const unitLabel = unit === 'horas' ? 'Carga (h)' : 'Créditos';
  const needed = gradeNeeded(
    result,
    parseNumber(target),
    parseNumber(nextWeight),
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
      <Panel
        title="Disciplinas"
        actions={
          <button
            type="button"
            className="btn btn-ghost !min-h-9 !px-3 text-sm"
            onClick={clear}
          >
            Limpar
          </button>
        }
      >
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <span className="text-sm text-muted">Ponderar por</span>
          <Segmented
            label="Ponderar por"
            value={unit}
            onChange={setUnit}
            options={[
              { value: 'horas', label: 'Carga horária' },
              { value: 'creditos', label: 'Créditos' },
            ]}
          />
        </div>
        <ul className="flex flex-col gap-3">
          {rows.map((row, index) => {
            const grade = parseNumber(row.grade);
            const weight = parseNumber(row.weight);
            const touched = row.grade !== '' || row.weight !== '';
            const bad = touched && !isValidCourse({ grade, weight });
            return (
              <li
                key={row.id}
                className="grid grid-cols-[1fr_5rem_5.5rem_auto] items-end gap-2"
              >
                <Field label="Disciplina" htmlFor={`${id}-name-${row.id}`}>
                  <input
                    id={`${id}-name-${row.id}`}
                    className="input"
                    value={row.name}
                    placeholder={`Disciplina ${index + 1}`}
                    onChange={(e) => update(row.id, { name: e.target.value })}
                  />
                </Field>
                <Field label="Nota" htmlFor={`${id}-grade-${row.id}`}>
                  <input
                    id={`${id}-grade-${row.id}`}
                    className="input"
                    inputMode="decimal"
                    value={row.grade}
                    aria-invalid={bad && !(grade >= 0 && grade <= 10)}
                    onChange={(e) => update(row.id, { grade: e.target.value })}
                  />
                </Field>
                <Field label={unitLabel} htmlFor={`${id}-weight-${row.id}`}>
                  <input
                    id={`${id}-weight-${row.id}`}
                    className="input"
                    inputMode="decimal"
                    value={row.weight}
                    aria-invalid={bad && !(weight > 0)}
                    onChange={(e) => update(row.id, { weight: e.target.value })}
                  />
                </Field>
                <button
                  type="button"
                  className="btn btn-ghost !px-3"
                  onClick={() => remove(row.id)}
                  disabled={rows.length === 1}
                  aria-label={`Remover ${row.name || `disciplina ${index + 1}`}`}
                >
                  ×
                </button>
              </li>
            );
          })}
        </ul>
        <button type="button" className="btn btn-ghost mt-4" onClick={add}>
          + Adicionar disciplina
        </button>
        <p className="mt-3 text-xs text-muted">
          Notas de 0 a 10. Os dados ficam salvos só neste navegador.
        </p>
      </Panel>

      <div className="flex flex-col gap-4">
        <Panel title="Seu CR">
          <div aria-live="polite">
            <StatGrid>
              <Stat label="CR" value={formatNumber(result.cr, 2)} highlight />
              <Stat
                label={unit === 'horas' ? 'Carga total' : 'Créditos'}
                value={`${formatNumber(result.totalWeight, 1)}${unit === 'horas' ? ' h' : ''}`}
              />
              <Stat
                label="Aprovadas"
                value={`${result.passed} de ${result.counted}`}
              />
            </StatGrid>
            {result.invalid > 0 && (
              <p className="mt-3 text-sm text-amber">
                {result.invalid === 1
                  ? '1 disciplina ficou de fora'
                  : `${result.invalid} disciplinas ficaram de fora`}{' '}
                por nota fora de 0 a 10 ou{' '}
                {unit === 'horas' ? 'carga' : 'créditos'} vazio.
              </p>
            )}
          </div>
          <Field
            label="Nota mínima para aprovação"
            htmlFor={`${id}-passing`}
            className="mt-4"
            hint="Só afeta a contagem de aprovadas."
          >
            <input
              id={`${id}-passing`}
              className="input"
              inputMode="decimal"
              value={passing}
              onChange={(e) => setPassing(e.target.value)}
            />
          </Field>
          <p className="mt-4 text-xs text-muted">
            CR = Σ(nota × {unit === 'horas' ? 'carga horária' : 'créditos'}) ÷
            Σ({unit === 'horas' ? 'carga horária' : 'créditos'}). Algumas
            instituições excluem reprovações por falta, trancamentos ou
            disciplinas optativas: confira o regulamento da sua.
          </p>
        </Panel>

        <Panel title="Meta de CR">
          <div className="grid grid-cols-2 gap-3">
            <Field label="CR desejado" htmlFor={`${id}-target`}>
              <input
                id={`${id}-target`}
                className="input"
                inputMode="decimal"
                placeholder="Ex.: 8"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
              />
            </Field>
            <Field
              label={`Próximo período (${unit === 'horas' ? 'h' : 'créditos'})`}
              htmlFor={`${id}-next`}
            >
              <input
                id={`${id}-next`}
                className="input"
                inputMode="decimal"
                placeholder={unit === 'horas' ? 'Ex.: 360' : 'Ex.: 24'}
                value={nextWeight}
                onChange={(e) => setNextWeight(e.target.value)}
              />
            </Field>
          </div>
          <p className="mt-3 text-sm" aria-live="polite">
            {!Number.isFinite(needed) ? (
              <span className="text-muted">
                Informe a meta e o tamanho do próximo período.
              </span>
            ) : needed > 10 ? (
              <span className="text-danger">
                Inalcançável neste período: seria preciso média{' '}
                {formatNumber(needed, 2)}.
              </span>
            ) : needed <= 0 ? (
              <span className="text-green">Meta já garantida.</span>
            ) : (
              <>
                Você precisa de média{' '}
                <strong className="gradient-text">
                  {formatNumber(needed, 2)}
                </strong>{' '}
                no próximo período.
              </>
            )}
          </p>
        </Panel>
      </div>
    </div>
  );
}
