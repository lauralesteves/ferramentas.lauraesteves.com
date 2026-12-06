import type { ReactNode } from 'react';

/** Caixa de mensagem com cor por tom. Use dentro de uma região aria-live. */
export function Notice({
  tone,
  title,
  children,
}: {
  tone: 'ok' | 'error' | 'warn' | 'info';
  title?: ReactNode;
  children?: ReactNode;
}) {
  const color = {
    ok: 'border-green/40 bg-green/10 text-green',
    error: 'border-danger/40 bg-danger/10 text-danger',
    warn: 'border-amber/40 bg-amber/10 text-amber',
    info: 'border-line bg-bg text-muted',
  }[tone];
  return (
    <div className={`rounded-xl border px-3 py-2 text-sm ${color}`}>
      {title && <p className="font-bold">{title}</p>}
      {children && <div className="text-text">{children}</div>}
    </div>
  );
}

/** Caixa de seleção com rótulo ao lado. */
export function Check({
  label,
  checked,
  onChange,
}: {
  label: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-text">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      {label}
    </label>
  );
}
