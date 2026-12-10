import { type ComponentType, lazy, Suspense, useMemo } from 'react';
import { usePageMeta } from '../../hooks/usePageMeta';
import { onLinkClick } from '../../lib/router';
import { strings as t } from '../../strings';
import {
  categories,
  type ToolMeta,
  toolsByCategory,
} from '../../tools/catalog';

/** Cada ferramenta mora em src/tools/<categoria>/<slug>/index.tsx e vira um chunk próprio. */
const modules = import.meta.glob<{ default: ComponentType }>(
  '../../tools/*/*/index.tsx',
);

const loaders = new Map<string, ReturnType<typeof lazy>>();

function getComponent(tool: ToolMeta) {
  const key = `../../tools/${tool.category}/${tool.slug}/index.tsx`;
  let component = loaders.get(key);
  if (!component) {
    const load = modules[key];
    component = lazy(load ?? (() => import('../ComingSoon/ComingSoon')));
    loaders.set(key, component);
  }
  return component;
}

export function ToolPage({ tool }: { tool: ToolMeta }) {
  usePageMeta(
    `${tool.name} | ${t.siteName}`,
    tool.description,
    `/${tool.slug}`,
  );
  const Tool = useMemo(() => getComponent(tool), [tool]);
  const category = categories.find((c) => c.id === tool.category);
  const related = toolsByCategory(tool.category)
    .filter((other) => other.slug !== tool.slug)
    .slice(0, 6);

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6">
      <nav aria-label="Trilha" className="pt-8 text-sm text-muted">
        <a href="/" onClick={onLinkClick} className="hover:text-cyan">
          {t.tool.back}
        </a>
        <span aria-hidden="true"> / </span>
        <a
          href={`/?categoria=${tool.category}`}
          data-scroll-to="todas"
          onClick={onLinkClick}
          className="hover:text-cyan"
        >
          {category?.name}
        </a>
      </nav>

      <header className="pt-4 pb-6">
        <h1 className="text-3xl font-extrabold sm:text-4xl">
          <span className="gradient-text">{tool.name}</span>
        </h1>
        <p className="mt-2 max-w-2xl text-muted">{tool.description}</p>
      </header>

      <Suspense
        fallback={
          <div className="h-64 animate-pulse rounded-2xl border border-line bg-surface" />
        }
      >
        <Tool />
      </Suspense>

      <p className="mt-6 text-xs text-muted">🔒 {t.tool.privacy}</p>

      {related.length > 0 && (
        <aside className="mt-12">
          <h2 className="mb-3 text-lg font-bold">
            {t.tool.related} {category?.name.toLowerCase()}
          </h2>
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
            {related.map((other) => (
              <li key={other.slug}>
                <a
                  href={`/${other.slug}`}
                  onClick={onLinkClick}
                  className="inline-block rounded-full border border-line bg-surface px-3 py-1.5 text-sm text-text transition-colors hover:border-cyan hover:text-cyan"
                >
                  {other.name}
                </a>
              </li>
            ))}
          </ul>
        </aside>
      )}
    </div>
  );
}
