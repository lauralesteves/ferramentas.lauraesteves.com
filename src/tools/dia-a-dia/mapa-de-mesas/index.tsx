import { type DragEvent, useId, useRef, useState } from 'react';
import { Field, Panel, Stat, StatGrid } from '../../../components/ui';
import { downloadText } from '../../../lib/download';
import { NumField } from '../_shared/b-NumField';
import { num } from '../_shared/b-num';
import {
  distribute,
  fromJson,
  type Guest,
  makeTables,
  moveGuest,
  parseGuests,
  type SeatingState,
  type Table,
  toCsv,
} from './lib';

const EXAMPLE = `Família Silva: Ana Silva, João Silva, Pedro Silva
Família Souza: Carla Souza, Marcos Souza
Amigos da faculdade: Bia, Caio, Duda, Enzo
Fernanda Lima
Gustavo Rocha, Helena Rocha
Igor Martins`;

const PRINT_CSS = `
@media print {
  body * { visibility: hidden !important; }
  .mapa-print, .mapa-print * { visibility: visible !important; }
  .mapa-print { position: absolute; inset: 0 auto auto 0; width: 100%; color: #000 !important; background: #fff !important; }
  .mapa-print .no-print { display: none !important; }
  .mapa-print section, .mapa-print li { border-color: #999 !important; background: #fff !important; color: #000 !important; break-inside: avoid; }
  .mapa-print h2, .mapa-print h3, .mapa-print p, .mapa-print span { color: #000 !important; }
}`;

export default function MapaDeMesas() {
  const id = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(EXAMPLE);
  const [count, setCount] = useState('3');
  const [capacity, setCapacity] = useState('6');
  const [state, setState] = useState<SeatingState>({ guests: [], tables: [] });
  const [message, setMessage] = useState('');
  const [dragging, setDragging] = useState<string | null>(null);

  const byId = new Map(state.guests.map((g) => [g.id, g]));
  const seated = new Set(state.tables.flatMap((t) => t.guests));
  const unseated = state.guests.filter((g) => !seated.has(g.id));
  const totalSeats = state.tables.reduce((s, t) => s + t.capacity, 0);

  const generate = () => {
    const guests = parseGuests(text);
    const tables = makeTables(num(count), num(capacity, 1));
    const r = distribute(guests, tables);
    setState({ guests, tables: r.tables });
    const parts = [
      `${guests.length} convidados distribuídos em ${tables.length} mesas.`,
    ];
    if (r.splitGroups.length)
      parts.push(
        `Grupos divididos por falta de lugar: ${r.splitGroups.join(', ')}.`,
      );
    if (r.unseated.length) parts.push(`${r.unseated.length} ficaram sem mesa.`);
    setMessage(parts.join(' '));
  };

  const redistribute = () => {
    const r = distribute(state.guests, state.tables);
    setState({ ...state, tables: r.tables });
    setMessage(
      r.unseated.length
        ? `Redistribuído. ${r.unseated.length} ficaram sem mesa.`
        : 'Redistribuído.',
    );
  };

  const move = (guestId: string, tableId: string | null) => {
    const target = state.tables.find((t) => t.id === tableId);
    const g = byId.get(guestId);
    if (
      target &&
      target.guests.length >= target.capacity &&
      !target.guests.includes(guestId)
    ) {
      setMessage(`${target.name} está cheia.`);
      return;
    }
    setState({ ...state, tables: moveGuest(state.tables, guestId, tableId) });
    setMessage(
      `${g?.name ?? 'Convidado'} foi para ${target?.name ?? 'sem mesa'}.`,
    );
  };

  const updateTable = (tid: string, patch: Partial<Table>) =>
    setState({
      ...state,
      tables: state.tables.map((t) => (t.id === tid ? { ...t, ...patch } : t)),
    });

  const addTable = () => {
    const n = state.tables.length + 1;
    let tid = `t${n}`;
    let k = n;
    while (state.tables.some((t) => t.id === tid)) {
      k += 1;
      tid = `t${k}`;
    }
    setState({
      ...state,
      tables: [
        ...state.tables,
        {
          id: tid,
          name: `Mesa ${n}`,
          capacity: Math.max(1, num(capacity, 1)),
          guests: [],
        },
      ],
    });
  };

  const removeTable = (tid: string) =>
    setState({ ...state, tables: state.tables.filter((t) => t.id !== tid) });

  const importJson = async (file: File) => {
    const parsed = fromJson(await file.text());
    if (!parsed) {
      setMessage('Arquivo JSON inválido.');
      return;
    }
    setState(parsed);
    setMessage(
      `Importado: ${parsed.guests.length} convidados e ${parsed.tables.length} mesas.`,
    );
  };

  const onDrop = (tableId: string | null) => (e: DragEvent) => {
    e.preventDefault();
    const gid = e.dataTransfer.getData('text/plain') || dragging;
    if (gid) move(gid, tableId);
    setDragging(null);
  };

  const renderGuest = (g: Guest, tableId: string | null) => (
    <li
      key={g.id}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', g.id);
        setDragging(g.id);
      }}
      onDragEnd={() => setDragging(null)}
      className="flex cursor-grab items-center justify-between gap-2 rounded-lg border border-line bg-bg px-2 py-1"
    >
      <span className="min-w-0 text-sm">
        <span className="block truncate">{g.name}</span>
        {g.group && (
          <span className="block truncate text-xs text-muted">{g.group}</span>
        )}
      </span>
      <select
        className="input no-print !min-h-8 !w-28 shrink-0 !py-0 text-xs"
        aria-label={`Mover ${g.name} para`}
        value={tableId ?? ''}
        onChange={(e) => move(g.id, e.target.value || null)}
      >
        <option value="">Sem mesa</option>
        {state.tables.map((t) => (
          <option key={t.id} value={t.id}>
            {t.name}
            {t.id !== tableId && t.guests.length >= t.capacity
              ? ' (cheia)'
              : ''}
          </option>
        ))}
      </select>
    </li>
  );

  const hasMap = state.tables.length > 0 || state.guests.length > 0;

  return (
    <div className="flex flex-col gap-4">
      <style>{PRINT_CSS}</style>
      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <Panel title="Convidados">
          <Field
            label="Cole a lista, um convidado ou grupo por linha"
            htmlFor={`${id}-lista`}
            hint='Para manter um grupo junto: "Família Silva: Ana, João, Pedro" ou só "Ana, João" na mesma linha.'
          >
            <textarea
              id={`${id}-lista`}
              className="input"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </Field>
        </Panel>
        <Panel title="Mesas">
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              <NumField
                label="Quantidade de mesas"
                value={count}
                onChange={setCount}
              />
              <NumField
                label="Lugares por mesa"
                value={capacity}
                onChange={setCapacity}
              />
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={generate}
            >
              Distribuir automaticamente
            </button>
            <p className="text-xs text-muted">
              Isso refaz o mapa a partir da lista. Depois ajuste nomes e lugares
              de cada mesa e mova pessoas arrastando ou pelo menu.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-ghost !min-h-9 text-sm"
                onClick={() => fileRef.current?.click()}
              >
                Importar JSON
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="sr-only"
                aria-label="Importar mapa de mesas em JSON"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) importJson(f);
                  e.target.value = '';
                }}
              />
            </div>
          </div>
        </Panel>
      </div>

      <p aria-live="polite" className="text-sm text-cyan">
        {message}
      </p>

      {hasMap && (
        <div className="mapa-print flex flex-col gap-4">
          <Panel
            title="Mapa de mesas"
            actions={
              <div className="no-print flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn btn-ghost !min-h-9 text-sm"
                  onClick={addTable}
                >
                  + Mesa
                </button>
                <button
                  type="button"
                  className="btn btn-ghost !min-h-9 text-sm"
                  onClick={redistribute}
                >
                  Redistribuir
                </button>
                <button
                  type="button"
                  className="btn btn-ghost !min-h-9 text-sm"
                  onClick={() =>
                    downloadText(
                      `﻿${toCsv(state)}`,
                      'mapa-de-mesas.csv',
                      'text/csv',
                    )
                  }
                >
                  Baixar CSV
                </button>
                <button
                  type="button"
                  className="btn btn-ghost !min-h-9 text-sm"
                  onClick={() =>
                    downloadText(
                      JSON.stringify(state, null, 2),
                      'mapa-de-mesas.json',
                      'application/json',
                    )
                  }
                >
                  Exportar JSON
                </button>
                <button
                  type="button"
                  className="btn btn-ghost !min-h-9 text-sm"
                  onClick={() => window.print()}
                >
                  Imprimir
                </button>
              </div>
            }
          >
            <div className="no-print mb-4">
              <StatGrid>
                <Stat label="Convidados" value={state.guests.length} />
                <Stat label="Lugares" value={totalSeats} />
                <Stat label="Sentados" value={seated.size} highlight />
                <Stat label="Sem mesa" value={unseated.length} />
              </StatGrid>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {state.tables.map((t) => {
                const full = t.guests.length >= t.capacity;
                return (
                  <section
                    key={t.id}
                    aria-label={t.name}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={onDrop(t.id)}
                    className={`rounded-xl border p-3 ${dragging ? 'border-cyan/60' : 'border-line'} bg-surface-2`}
                  >
                    <header className="mb-2 flex items-center gap-2">
                      <input
                        className="input no-print !min-h-9 font-bold"
                        aria-label="Nome da mesa"
                        value={t.name}
                        onChange={(e) =>
                          updateTable(t.id, { name: e.target.value })
                        }
                      />
                      <h3 className="hidden font-bold print:block">{t.name}</h3>
                      <input
                        className="input no-print !min-h-9 !w-16"
                        inputMode="numeric"
                        aria-label={`Lugares da ${t.name}`}
                        value={t.capacity}
                        onChange={(e) =>
                          updateTable(t.id, {
                            capacity: Math.max(
                              1,
                              Math.floor(num(e.target.value, 1)),
                            ),
                          })
                        }
                      />
                      <button
                        type="button"
                        className="btn btn-ghost no-print !min-h-9 !px-2"
                        aria-label={`Remover ${t.name}`}
                        onClick={() => removeTable(t.id)}
                      >
                        ×
                      </button>
                    </header>
                    <p
                      className={`mb-2 text-xs ${full ? 'text-amber' : 'text-muted'}`}
                    >
                      {t.guests.length} de {t.capacity} lugares
                    </p>
                    <ul className="flex flex-col gap-1">
                      {t.guests.map((gid) => {
                        const g = byId.get(gid);
                        return g ? renderGuest(g, t.id) : null;
                      })}
                    </ul>
                  </section>
                );
              })}
            </div>
            {unseated.length > 0 && (
              <section
                aria-label="Sem mesa"
                onDragOver={(e) => e.preventDefault()}
                onDrop={onDrop(null)}
                className="mt-4 rounded-xl border border-dashed border-danger/60 p-3"
              >
                <h3 className="mb-2 text-sm font-bold text-danger">
                  Sem mesa ({unseated.length})
                </h3>
                <ul className="grid gap-1 sm:grid-cols-2 xl:grid-cols-3">
                  {unseated.map((g) => renderGuest(g, null))}
                </ul>
              </section>
            )}
          </Panel>
        </div>
      )}
      <p className="text-xs text-muted">
        O mapa fica só na memória desta aba. Exporte o JSON para continuar
        depois.
      </p>
    </div>
  );
}
