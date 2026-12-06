export interface Guest {
  id: string;
  name: string;
  /** Nome do grupo (família, turma) ou vazio para convidado avulso. */
  group: string;
}

export interface Table {
  id: string;
  name: string;
  capacity: number;
  guests: string[];
}

export interface SeatingState {
  guests: Guest[];
  tables: Table[];
}

/**
 * Lê a lista colada. Cada linha é um convidado, ou um grupo:
 *  - "Família Silva: Ana, Bruno, Carla"  → grupo nomeado
 *  - "Ana, Bruno"                          → grupo sem nome (fica junto)
 *  - "Ana"                                 → avulso
 */
export function parseGuests(text: string): Guest[] {
  const guests: Guest[] = [];
  let n = 0;
  text.split(/\r?\n/).forEach((raw, lineIdx) => {
    const line = raw.trim();
    if (!line) return;
    let group = '';
    let list = line;
    const colon = line.indexOf(':');
    if (colon > 0) {
      group = line.slice(0, colon).trim();
      list = line.slice(colon + 1);
    }
    const names = list
      .split(/[,;]/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (names.length > 1 && !group) group = `Grupo ${lineIdx + 1}`;
    for (const name of names) {
      n += 1;
      guests.push({ id: `g${n}`, name, group });
    }
  });
  return guests;
}

export function makeTables(count: number, capacity: number): Table[] {
  const c = Math.max(0, Math.floor(count));
  return Array.from({ length: c }, (_, i) => ({
    id: `t${i + 1}`,
    name: `Mesa ${i + 1}`,
    capacity: Math.max(1, Math.floor(capacity)),
    guests: [],
  }));
}

export interface DistributeResult {
  tables: Table[];
  unseated: string[];
  /** Grupos que precisaram ser divididos entre mesas. */
  splitGroups: string[];
}

/**
 * Distribuição automática: grupos maiores primeiro, cada grupo inteiro na mesa
 * com mais lugares livres onde ele caiba. Grupos maiores que qualquer mesa são
 * divididos entre as mesas com mais espaço.
 */
export function distribute(
  guests: Guest[],
  tablesIn: Table[],
): DistributeResult {
  const tables = tablesIn.map((t) => ({ ...t, guests: [] as string[] }));
  const units: { group: string; ids: string[] }[] = [];
  const byGroup = new Map<string, string[]>();
  for (const g of guests) {
    if (!g.group) units.push({ group: '', ids: [g.id] });
    else {
      const list = byGroup.get(g.group) ?? [];
      if (list.length === 0) units.push({ group: g.group, ids: list });
      list.push(g.id);
      byGroup.set(g.group, list);
    }
  }
  // ordenação estável: maiores primeiro
  const order = units.map((u, i) => ({ u, i }));
  order.sort((a, b) => b.u.ids.length - a.u.ids.length || a.i - b.i);

  const free = (t: Table) => t.capacity - t.guests.length;
  const unseated: string[] = [];
  const splitGroups: string[] = [];

  for (const { u } of order) {
    const fit = tables
      .filter((t) => free(t) >= u.ids.length)
      .sort((a, b) => free(b) - free(a))[0];
    if (fit) {
      fit.guests.push(...u.ids);
      continue;
    }
    // divide entre as mesas com mais espaço
    const remaining = [...u.ids];
    const sorted = [...tables].sort((a, b) => free(b) - free(a));
    let used = 0;
    for (const t of sorted) {
      if (!remaining.length) break;
      const take = remaining.splice(0, free(t));
      if (take.length) {
        t.guests.push(...take);
        used += 1;
      }
    }
    if (used > 1 && u.group) splitGroups.push(u.group);
    unseated.push(...remaining);
  }
  return { tables, unseated, splitGroups };
}

/** Move um convidado para outra mesa (ou para "sem mesa" com tableId null). */
export function moveGuest(
  tables: Table[],
  guestId: string,
  tableId: string | null,
): Table[] {
  return tables.map((t) => {
    const without = t.guests.filter((g) => g !== guestId);
    if (t.id === tableId) return { ...t, guests: [...without, guestId] };
    return without.length === t.guests.length ? t : { ...t, guests: without };
  });
}

const csvCell = (s: string) =>
  /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;

/** CSV com ponto e vírgula (abre direto no Excel em pt-BR). */
export function toCsv(state: SeatingState): string {
  const byId = new Map(state.guests.map((g) => [g.id, g]));
  const seated = new Set<string>();
  const rows = [['Mesa', 'Lugar', 'Convidado', 'Grupo']];
  for (const t of state.tables) {
    t.guests.forEach((id, i) => {
      const g = byId.get(id);
      if (!g) return;
      seated.add(id);
      rows.push([t.name, String(i + 1), g.name, g.group]);
    });
  }
  for (const g of state.guests)
    if (!seated.has(g.id)) rows.push(['Sem mesa', '', g.name, g.group]);
  return rows.map((r) => r.map(csvCell).join(';')).join('\r\n');
}

/** Valida e normaliza um JSON importado. */
export function fromJson(text: string): SeatingState | null {
  try {
    const data = JSON.parse(text) as Partial<SeatingState>;
    if (!Array.isArray(data.guests) || !Array.isArray(data.tables)) return null;
    const guests: Guest[] = data.guests
      .filter(
        (g) => g && typeof g.id === 'string' && typeof g.name === 'string',
      )
      .map((g) => ({
        id: g.id,
        name: g.name,
        group: typeof g.group === 'string' ? g.group : '',
      }));
    const ids = new Set(guests.map((g) => g.id));
    const tables: Table[] = data.tables
      .filter((t) => t && typeof t.id === 'string')
      .map((t) => ({
        id: t.id,
        name: typeof t.name === 'string' ? t.name : t.id,
        capacity:
          Number.isFinite(t.capacity) && t.capacity > 0
            ? Math.floor(t.capacity)
            : 1,
        guests: Array.isArray(t.guests)
          ? t.guests.filter((id) => ids.has(id))
          : [],
      }));
    return { guests, tables };
  } catch {
    return null;
  }
}
