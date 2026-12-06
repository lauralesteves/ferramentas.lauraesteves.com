/** Leitura e escrita de CSV/TSV simples (RFC 4180, com aspas). */

/** Descobre o separador mais provável olhando a primeira linha. */
export function detectDelimiter(text: string): string {
  const first = text.split(/\r?\n/, 1)[0] ?? '';
  const candidates = ['\t', ';', ',', '|'];
  let best = ',';
  let bestCount = 0;
  for (const c of candidates) {
    const count = first.split(c).length - 1;
    if (count > bestCount) {
      best = c;
      bestCount = count;
    }
  }
  return best;
}

/** Converte texto CSV em matriz de células. Linhas totalmente vazias são ignoradas. */
export function parseCsv(
  text: string,
  delimiter = detectDelimiter(text),
): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  let i = 0;
  const pushRow = () => {
    row.push(cell);
    if (!(row.length === 1 && row[0].trim() === '')) rows.push(row);
    row = [];
    cell = '';
  };
  while (i < text.length) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"' && cell === '') {
      quoted = true;
    } else if (ch === delimiter) {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i += 1;
      pushRow();
    } else {
      cell += ch;
    }
    i += 1;
  }
  if (cell !== '' || row.length) pushRow();
  return rows;
}

function escapeCell(value: string, delimiter: string): string {
  return /["\r\n]/.test(value) || value.includes(delimiter)
    ? `"${value.replace(/"/g, '""')}"`
    : value;
}

/** Gera CSV com aspas quando preciso. */
export function toCsv(rows: string[][], delimiter = ','): string {
  return rows
    .map((row) =>
      row.map((cell) => escapeCell(cell, delimiter)).join(delimiter),
    )
    .join('\r\n');
}
