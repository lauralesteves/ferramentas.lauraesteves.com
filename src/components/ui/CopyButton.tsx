import { useEffect, useState } from 'react';
import { strings as t } from '../../strings';

/** Copia `value` para a área de transferência e mostra "Copiado!" por 1,5 s. */
export function CopyButton({
  value,
  label = t.ui.copy,
  className = '',
}: {
  value: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(id);
  }, [copied]);

  return (
    <button
      type="button"
      className={`btn btn-ghost !min-h-9 !px-3 text-sm ${className}`}
      disabled={value === ''}
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setCopied(true);
      }}
    >
      <span aria-live="polite">{copied ? t.ui.copied : label}</span>
    </button>
  );
}
