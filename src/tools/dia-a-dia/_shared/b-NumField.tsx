import { type ReactNode, useId } from 'react';
import { Field } from '../../../components/ui';

/** Campo numérico com vírgula decimal e unidade ao lado. */
export function NumField({
  label,
  value,
  onChange,
  unit,
  hint,
  className = '',
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  unit?: string;
  hint?: string;
  className?: string;
  placeholder?: string;
}) {
  const id = useId();
  return (
    <Field label={label} htmlFor={id} hint={hint} className={className}>
      <div className="relative">
        <input
          id={id}
          className={`input ${unit ? 'pr-12' : ''}`}
          inputMode="decimal"
          autoComplete="off"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
        {unit && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted"
          >
            {unit}
          </span>
        )}
      </div>
    </Field>
  );
}

/** Aviso de estimativa padronizado. */
export function EstimateNote({ children }: { children: ReactNode }) {
  return (
    <p className="mt-3 rounded-xl border border-amber/30 bg-amber/5 p-3 text-xs text-muted">
      <strong className="text-amber">Estimativa.</strong> {children}
    </p>
  );
}
