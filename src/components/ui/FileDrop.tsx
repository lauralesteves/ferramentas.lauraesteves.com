import { type DragEvent, useId, useRef, useState } from 'react';
import { strings as t } from '../../strings';

/** Área de soltar arquivos. Os arquivos nunca saem do navegador. */
export function FileDrop({
  accept,
  multiple = false,
  onFiles,
  label,
  hint,
}: {
  accept?: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  label?: string;
  hint?: string;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setOver(false);
    const files = Array.from(event.dataTransfer.files);
    if (files.length) onFiles(multiple ? files : files.slice(0, 1));
  };

  return (
    <label
      htmlFor={id}
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={handleDrop}
      className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-10 text-center transition-colors ${
        over ? 'border-cyan bg-cyan/5' : 'border-line bg-bg hover:border-purple'
      }`}
    >
      <span className="font-medium text-text">
        {label ?? (multiple ? t.ui.dropFiles : t.ui.dropFile)}
      </span>
      {hint && <span className="text-xs text-muted">{hint}</span>}
      <input
        ref={input}
        id={id}
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          if (files.length) onFiles(files);
          event.target.value = '';
        }}
      />
    </label>
  );
}
