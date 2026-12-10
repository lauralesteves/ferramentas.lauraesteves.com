import { strings as t } from '../../strings';
import { type CategoryId, categories } from '../../tools/catalog';

interface Props {
  value: CategoryId | null;
  /** Quantas ferramentas da busca atual caem em cada categoria. */
  counts: Partial<Record<CategoryId, number>>;
  total: number;
  onChange: (value: CategoryId | null) => void;
}

const options: { id: CategoryId | null; name: string }[] = [
  { id: null, name: t.home.allCategories },
  ...categories.map(({ id, name }) => ({ id, name })),
];

/**
 * Chips de categoria com escolha única. São radios nativos num grupo
 * rotulado: só o marcado entra no Tab e as setas trocam a escolha, como em
 * qualquer grupo de radio. O radio fica invisível e o chip é o rótulo.
 */
export function CategoryChips({ value, counts, total, onChange }: Props) {
  return (
    <fieldset className="m-0 flex min-w-0 flex-wrap gap-2 border-0 p-0">
      <legend className="sr-only">{t.home.filterLabel}</legend>
      {options.map((option) => {
        const checked = option.id === value;
        const count = option.id ? (counts[option.id] ?? 0) : total;
        return (
          <label
            key={option.id ?? 'todas'}
            className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-cyan ${
              checked
                ? 'border-cyan bg-cyan/10 text-cyan'
                : 'border-line bg-surface/60 text-text hover:border-cyan/60 hover:text-cyan'
            }`}
          >
            <input
              type="radio"
              name="categoria"
              className="sr-only"
              aria-label={`${option.name}, ${t.home.count(count)}`}
              checked={checked}
              onChange={() => onChange(option.id)}
            />
            <span aria-hidden="true">{option.name}</span>
            <span
              aria-hidden="true"
              className={`font-mono text-xs ${checked ? 'text-cyan' : 'text-muted'} ${
                count === 0 ? 'opacity-50' : ''
              }`}
            >
              {count}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}
