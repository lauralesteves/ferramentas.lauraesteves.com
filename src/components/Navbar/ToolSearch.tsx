import { type KeyboardEvent, type Ref, useMemo, useRef, useState } from 'react';
import { navigate } from '../../lib/router';
import { strings as t } from '../../strings';
import { categories } from '../../tools/catalog';
import { homeHref } from '../Home/filters';
import { suggestTools } from '../Home/search';

const categoryName = new Map(categories.map((c) => [c.id, c.name]));

function SearchIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      className="size-4"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

interface Props {
  /** Prefixo dos ids (há uma busca no desktop e outra no menu mobile). */
  id: string;
  inputRef?: Ref<HTMLInputElement>;
  /** Lista dentro do fluxo (menu mobile) em vez de flutuando sob o campo. */
  inline?: boolean;
  /** Chamado antes de navegar (o menu mobile fecha). */
  onNavigate?: () => void;
  className?: string;
}

/**
 * Busca global no padrão ARIA combobox + listbox: o foco fica no campo e
 * `aria-activedescendant` aponta a opção ativa. Até 8 ferramentas, mais
 * "Ver todos os resultados", que leva para a busca da home.
 */
export function ToolSearch({
  id,
  inputRef,
  inline = false,
  onNavigate,
  className = '',
}: Props) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const ownRef = useRef<HTMLInputElement | null>(null);

  const trimmed = query.trim();
  const suggestions = useMemo(() => suggestTools(trimmed), [trimmed]);
  // A última opção é sempre "Ver todos os resultados".
  const optionCount = trimmed ? suggestions.length + 1 : 0;
  const expanded = open && optionCount > 0;
  const listId = `${id}-lista`;
  const optionId = (index: number) => `${id}-opcao-${index}`;

  const close = () => {
    setOpen(false);
    setActive(-1);
  };

  const choose = (index: number) => {
    const tool = suggestions[index];
    setQuery('');
    close();
    ownRef.current?.blur();
    onNavigate?.();
    if (tool) navigate(`/${tool.slug}`);
    else navigate(homeHref({ q: trimmed }), 'todas');
  };

  const move = (delta: 1 | -1) => {
    if (!expanded) {
      setOpen(true);
      setActive(delta === 1 ? 0 : optionCount - 1);
      return;
    }
    setActive((current) =>
      current === -1
        ? delta === 1
          ? 0
          : optionCount - 1
        : (current + delta + optionCount) % optionCount,
    );
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        if (optionCount === 0) return;
        event.preventDefault();
        move(event.key === 'ArrowDown' ? 1 : -1);
        break;
      case 'Enter':
        if (!trimmed) return;
        event.preventDefault();
        // Sem opção ativa, Enter leva para todos os resultados.
        choose(expanded && active >= 0 ? active : suggestions.length);
        break;
      case 'Escape':
        if (expanded) {
          event.preventDefault();
          close();
        } else if (query) {
          event.preventDefault();
          setQuery('');
        }
        break;
      case 'Tab':
        close();
        break;
    }
  };

  const setRefs = (element: HTMLInputElement | null) => {
    ownRef.current = element;
    if (typeof inputRef === 'function') inputRef(element);
    else if (inputRef) inputRef.current = element;
  };

  return (
    <div className={`relative ${className}`}>
      <label htmlFor={`${id}-campo`} className="sr-only">
        {t.search.label}
      </label>
      <div className="relative">
        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted">
          <SearchIcon />
        </span>
        <input
          ref={setRefs}
          id={`${id}-campo`}
          type="text"
          role="combobox"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            expanded && active >= 0 ? optionId(active) : undefined
          }
          aria-keyshortcuts="/ Control+K Meta+K"
          aria-describedby={`${id}-atalho`}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="search"
          placeholder={t.search.placeholder}
          className="input min-h-9! py-1.5! pr-9! pl-9! text-sm!"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onBlur={close}
          onKeyDown={onKeyDown}
        />
        <span id={`${id}-atalho`} className="sr-only">
          {t.search.shortcut}
        </span>
        {!query && !open && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 rounded border border-line px-1.5 font-mono text-xs text-muted md:block"
          >
            /
          </span>
        )}
      </div>

      <div role="status" className="sr-only">
        {expanded ? t.search.status(suggestions.length) : ''}
      </div>

      <div
        hidden={!expanded}
        className={
          inline
            ? 'mt-2 overflow-hidden rounded-xl border border-line bg-surface'
            : 'absolute top-full right-0 z-50 mt-2 w-[min(26rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-line bg-surface shadow-2xl shadow-black/40'
        }
      >
        {suggestions.length === 0 && (
          <p aria-hidden="true" className="m-0 px-3 pt-3 text-sm text-muted">
            {t.search.none}
          </p>
        )}
        <div
          id={listId}
          role="listbox"
          aria-label={t.search.suggestions}
          className="max-h-[70vh] overflow-y-auto p-1.5"
        >
          {suggestions.map((tool, index) => (
            // biome-ignore lint/a11y/useKeyWithClickEvents: o teclado fica no campo (aria-activedescendant).
            <div
              key={tool.slug}
              id={optionId(index)}
              role="option"
              tabIndex={-1}
              aria-selected={index === active}
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setActive(index)}
              onClick={() => choose(index)}
              className={`flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 ${
                index === active ? 'bg-surface-2 ring-1 ring-cyan/60' : ''
              }`}
            >
              <span
                aria-hidden="true"
                className="gradient-text flex size-8 shrink-0 items-center justify-center rounded-md bg-bg font-mono text-[11px] font-bold"
              >
                {tool.glyph}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm text-text">
                {tool.name}
              </span>
              <span className="shrink-0 text-xs text-muted">
                {categoryName.get(tool.category)}
              </span>
            </div>
          ))}
          {trimmed && (
            // biome-ignore lint/a11y/useKeyWithClickEvents: o teclado fica no campo (aria-activedescendant).
            <div
              id={optionId(suggestions.length)}
              role="option"
              tabIndex={-1}
              aria-selected={active === suggestions.length}
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setActive(suggestions.length)}
              onClick={() => choose(suggestions.length)}
              className={`mt-1 cursor-pointer truncate rounded-lg border-t border-line px-2 py-2 text-sm text-cyan ${
                active === suggestions.length
                  ? 'bg-surface-2 ring-1 ring-cyan/60'
                  : ''
              }`}
            >
              {t.search.seeAll(trimmed)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
