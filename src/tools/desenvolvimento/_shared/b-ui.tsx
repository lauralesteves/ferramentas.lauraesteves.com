import type { ReactNode } from 'react';
import { Stat, StatGrid } from '../../../components/ui';
import { formatBytes, formatNumber } from '../../../lib/format';

/** Tamanho em bytes (UTF-8) de um texto. */
export const byteSize = (text: string): number =>
  new TextEncoder().encode(text).length;

/** Mensagem de erro anunciada por leitores de tela. */
export function ErrorBox({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-danger/50 bg-danger/10 px-3 py-2 text-sm text-danger"
    >
      {children}
    </div>
  );
}

/** Aviso não bloqueante. */
export function WarningBox({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-amber/50 bg-amber/10 px-3 py-2 text-sm text-amber">
      {children}
    </div>
  );
}

/** Mensagem de sucesso. */
export function OkBox({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-green/50 bg-green/10 px-3 py-2 text-sm text-green">
      {children}
    </div>
  );
}

/** Antes, depois e economia de um minificador. */
export function SizeStats({
  before,
  after,
}: {
  before: string;
  after: string;
}) {
  const a = byteSize(before);
  const b = byteSize(after);
  const saved = a > 0 ? ((a - b) / a) * 100 : 0;
  return (
    <div aria-live="polite">
      <StatGrid>
        <Stat label="Antes" value={formatBytes(a)} />
        <Stat label="Depois" value={formatBytes(b)} />
        <Stat
          label="Economia"
          value={`${formatNumber(saved, 1)}%`}
          hint={`${formatBytes(Math.max(0, a - b))} a menos`}
          highlight
        />
      </StatGrid>
    </div>
  );
}

/** Prévia em tabela das primeiras linhas de um CSV. */
export function CsvPreview({
  rows,
  header = true,
  max = 8,
}: {
  rows: string[][];
  header?: boolean;
  max?: number;
}) {
  if (!rows.length) return null;
  const head = header ? rows[0] : null;
  const body = (header ? rows.slice(1) : rows).slice(0, max);
  const width = Math.max(...rows.slice(0, max + 1).map((r) => r.length));
  const cols = Array.from({ length: width }, (_, i) => i);
  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="w-full border-collapse text-left text-xs">
        {head && (
          <thead className="bg-surface-2 text-muted">
            <tr>
              {cols.map((i) => (
                <th key={i} scope="col" className="px-2 py-1.5 font-semibold">
                  {head[i] ?? ''}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody className="font-mono">
          {body.map((row, r) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: linhas estáticas da prévia
            <tr key={r} className="border-t border-line">
              {cols.map((i) => (
                <td
                  key={i}
                  className="max-w-48 truncate px-2 py-1.5 whitespace-pre"
                >
                  {row[i] ?? ''}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Lê um arquivo de texto do disco (sem sair do navegador). */
export const readFileText = (file: File): Promise<string> => file.text();

/** Caixa de seleção com rótulo clicável. */
export function Check({
  label,
  checked,
  onChange,
  hint,
}: {
  label: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
  hint?: ReactNode;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-2 text-sm text-text">
      <input
        type="checkbox"
        className="mt-0.5 shrink-0"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>
        {label}
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
    </label>
  );
}
