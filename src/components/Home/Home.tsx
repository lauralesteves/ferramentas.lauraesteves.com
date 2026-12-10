import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { usePageMeta } from '../../hooks/usePageMeta';
import {
  getNavigationType,
  replaceSearch,
  scrollToId,
  useHash,
  useSearch,
} from '../../lib/router';
import { strings as t } from '../../strings';
import { type CategoryId, categories, tools } from '../../tools/catalog';
import { CategoryChips } from './CategoryChips';
import {
  type HomeFilters,
  isLegacyCategoryHash,
  parseFilters,
  serializeFilters,
} from './filters';
import { countByCategory, searchTools } from './search';
import { ToolCard } from './ToolCard';

const HOME_DESCRIPTION =
  'Ferramentas online gratuitas que rodam no navegador: texto, desenvolvimento, design, arquivos, dia a dia e nomes. Sem cadastro e sem instalar nada.';

/** Posição global (1-based) de cada ferramenta, para o número no card. */
const positions = new Map(tools.map((tool, i) => [tool.slug, i + 1]));

export function Home() {
  usePageMeta(t.siteName, HOME_DESCRIPTION, '/');
  const search = useSearch();
  const hash = useHash();
  const [filters, setFilters] = useState<HomeFilters>(() =>
    parseFilters(window.location.search, window.location.hash),
  );
  const { q: query, categoria } = filters;
  /** Último `?…` escrito pela própria home, para não reler o que acabou de escrever. */
  const written = useRef<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // URL → estado: ao abrir um link, ao voltar/avançar e nos links `/#<categoria>` antigos.
  useLayoutEffect(() => {
    const legacy = isLegacyCategoryHash(hash);
    if (search === written.current && !legacy) return;
    const next = parseFilters(search, hash);
    const scroll =
      written.current === null &&
      next.categoria !== null &&
      getNavigationType() !== 'pop';
    setFilters(next);
    const canonical = serializeFilters(next);
    written.current = canonical;
    if (legacy || canonical !== search) replaceSearch(canonical);
    if (scroll) scrollToId('todas');
  }, [search, hash]);

  // Estado → URL, sem encher o histórico.
  const update = (next: HomeFilters) => {
    setFilters(next);
    const serialized = serializeFilters(next);
    written.current = serialized;
    replaceSearch(serialized);
  };
  const setQuery = (q: string) => update({ q, categoria });
  const setCategory = (id: CategoryId | null) =>
    update({ q: query, categoria: id });
  const clearFilters = () => {
    update({ q: '', categoria: null });
    inputRef.current?.focus();
  };
  const showAllCategories = () => {
    setCategory(null);
    inputRef.current?.focus();
  };

  const matching = useMemo(() => searchTools(tools, query), [query]);
  const counts = useMemo(() => countByCategory(matching), [matching]);
  const filtered = categoria
    ? matching.filter((tool) => tool.category === categoria)
    : matching;
  const activeCategory = categories.find((c) => c.id === categoria);
  const hasFilters = query.trim() !== '' || categoria !== null;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <header className="py-12 sm:py-20">
        <p className="text-sm font-medium uppercase tracking-widest text-cyan">
          {t.home.eyebrow}
        </p>
        <h1 className="mt-3 max-w-3xl text-4xl font-extrabold leading-tight sm:text-6xl">
          <span className="gradient-text">{t.home.title}</span>
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-muted">{t.home.lead}</p>
        <p className="mt-6 max-w-2xl rounded-xl border border-line bg-surface/60 px-4 py-3 text-sm text-text">
          <strong className="text-cyan">{t.home.privacyTitle}</strong>{' '}
          {t.home.privacy}
        </p>
      </header>

      <section aria-labelledby="todas">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="todas" className="text-2xl font-bold">
              {t.home.allTools}
            </h2>
            <p className="text-sm text-muted">{t.home.count(tools.length)}</p>
          </div>
          <div className="w-full sm:w-80">
            <label htmlFor="busca" className="sr-only">
              {t.home.searchLabel}
            </label>
            <input
              ref={inputRef}
              id="busca"
              type="search"
              className="input"
              placeholder={t.home.searchPlaceholder}
              aria-keyshortcuts="/"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
        </div>
        <div className="mt-5">
          <CategoryChips
            value={categoria}
            counts={counts}
            total={matching.length}
            onChange={setCategory}
          />
        </div>
        <div className="mt-3 flex min-h-6 flex-wrap items-center gap-x-4 gap-y-1">
          <p className="m-0 text-xs text-muted" aria-live="polite">
            {t.home.showing(
              filtered.length,
              tools.length,
              activeCategory?.name,
            )}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="link cursor-pointer text-xs"
            >
              {t.home.clearFilters}
            </button>
          )}
        </div>

        {filtered.length === 0 && (
          <div className="mt-10 text-center text-muted">
            {activeCategory && matching.length > 0 ? (
              <>
                <p>
                  {t.home.emptyInCategory(activeCategory.name, matching.length)}
                </p>
                <button
                  type="button"
                  onClick={showAllCategories}
                  className="btn btn-ghost mt-4"
                >
                  {t.home.seeAllCategories}
                </button>
              </>
            ) : (
              <p>{t.home.empty}</p>
            )}
          </div>
        )}

        {categories.map((category) => {
          if (categoria && category.id !== categoria) return null;
          const list = filtered.filter((tool) => tool.category === category.id);
          if (list.length === 0) return null;
          return (
            <section
              key={category.id}
              id={category.id}
              aria-labelledby={`${category.id}-titulo`}
              className="mt-10"
            >
              <div className="mb-4 flex items-baseline gap-3 border-b border-line pb-2">
                <h3
                  id={`${category.id}-titulo`}
                  className="text-xl font-bold text-text"
                >
                  {category.name}
                </h3>
                <span className="text-sm text-muted">
                  {t.home.count(list.length)}
                </span>
                <span className="ml-auto hidden text-sm text-muted md:inline">
                  {category.description}
                </span>
              </div>
              <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((tool) => (
                  <li key={tool.slug}>
                    <ToolCard
                      tool={tool}
                      index={positions.get(tool.slug) ?? 0}
                    />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </section>
    </div>
  );
}
