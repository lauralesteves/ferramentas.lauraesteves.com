import type { ReactNode } from 'react';

/** Resultado em destaque: rótulo pequeno em cima, valor grande embaixo. */
export function Stat({
  label,
  value,
  hint,
  highlight = false,
}: {
  label: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border bg-bg p-3 ${highlight ? 'gradient-border' : 'border-line'}`}
    >
      <p className="text-xs uppercase tracking-wide text-muted">{label}</p>
      <p
        className={`mt-1 break-words font-title text-2xl font-bold ${highlight ? 'gradient-text' : 'text-text'}`}
      >
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

/** Grade responsiva de Stat. */
export function StatGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {children}
    </div>
  );
}
