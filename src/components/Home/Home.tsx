import { useMemo, useState } from 'react';
import { usePageMeta } from '../../hooks/usePageMeta';
import { strings as t } from '../../strings';
import { categories, tools } from '../../tools/catalog';
import { matchesQuery } from './search';
import { ToolCard } from './ToolCard';

const HOME_DESCRIPTION =
  'Ferramentas online gratuitas que rodam no navegador: texto, desenvolvimento, design, arquivos, dia a dia e nomes. Sem cadastro e sem instalar nada.';

/** Posição global (1-based) de cada ferramenta, para o número no card. */
const positions = new Map(tools.map((tool, i) => [tool.slug, i + 1]));

export function Home() {
  usePageMeta(t.siteName, HOME_DESCRIPTION, '/');
  const [query, setQuery] = useState('');

  const filtered = useMemo(
    () => tools.filter((tool) => matchesQuery(tool, query)),
    [query],
  );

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
              id="busca"
              type="search"
              className="input"
              placeholder={t.home.searchPlaceholder}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
        </div>
        <p className="mt-3 text-xs text-muted" aria-live="polite">
          {t.home.showing(filtered.length, tools.length)}
        </p>

        {filtered.length === 0 && (
          <p className="mt-10 text-center text-muted">{t.home.empty}</p>
        )}

        {categories.map((category) => {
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
