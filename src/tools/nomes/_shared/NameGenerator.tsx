import { type ReactNode, useCallback, useEffect, useId, useState } from 'react';
import { CopyButton, Field, Panel } from '../../../components/ui';

const COUNTS = ['5', '10', '20', '30'];

function readSession(key: string): string[] {
  try {
    const raw = sessionStorage.getItem(key);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === 'string')
      : [];
  } catch {
    return [];
  }
}

/** Favoritos guardados só nesta aba (sessionStorage). */
function useSessionFavorites(key: string) {
  const [favorites, setFavorites] = useState<string[]>(() => readSession(key));
  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(favorites));
    } catch {
      // Sem sessionStorage (modo privado restrito): os favoritos ficam só na memória.
    }
  }, [key, favorites]);
  return [favorites, setFavorites] as const;
}

function Star({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      aria-hidden="true"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    >
      <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
    </svg>
  );
}

/**
 * Casca comum dos geradores de nomes: opções à esquerda, lista gerada à
 * direita (com copiar e favoritar) e favoritos da sessão embaixo.
 */
export function NameGenerator({
  storageKey,
  controls,
  generate,
  resultTitle = 'Ideias',
}: {
  storageKey: string;
  controls: ReactNode;
  /** Deve ser memorizada com `useCallback`: muda quando as opções mudam. */
  generate: (count: number) => string[];
  resultTitle?: string;
}) {
  const id = useId();
  const [count, setCount] = useState('10');
  const [names, setNames] = useState<string[]>([]);
  const [favorites, setFavorites] = useSessionFavorites(
    `nomes:favoritos:${storageKey}`,
  );

  const regenerate = useCallback(
    () => setNames(generate(Number(count))),
    [generate, count],
  );

  useEffect(() => {
    regenerate();
  }, [regenerate]);

  const isFavorite = (name: string) => favorites.includes(name);
  const toggleFavorite = (name: string) =>
    setFavorites((list) =>
      list.includes(name) ? list.filter((n) => n !== name) : [...list, name],
    );

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <Panel title="Opções">
          <div className="flex flex-col gap-4">
            {controls}
            <Field label="Quantos nomes" htmlFor={`${id}-count`}>
              <select
                id={`${id}-count`}
                className="input"
                value={count}
                onChange={(e) => setCount(e.target.value)}
              >
                {COUNTS.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </Field>
            <button
              type="button"
              className="btn btn-primary"
              onClick={regenerate}
            >
              Gerar outros nomes
            </button>
          </div>
        </Panel>

        <Panel
          title={resultTitle}
          actions={<CopyButton value={names.join('\n')} label="Copiar todos" />}
        >
          {names.length === 0 ? (
            <p className="text-sm text-muted">
              Nenhum nome com essas opções. Tente outra combinação.
            </p>
          ) : (
            <ul className="flex flex-col gap-2" aria-live="polite">
              {names.map((name) => {
                const fav = isFavorite(name);
                return (
                  <li
                    key={name}
                    className="flex items-center gap-2 rounded-xl border border-line bg-bg px-3 py-2"
                  >
                    <span className="min-w-0 flex-1 break-words font-title text-base font-semibold text-text">
                      {name}
                    </span>
                    <button
                      type="button"
                      className={`btn btn-ghost !min-h-9 !px-2 ${fav ? '!text-amber' : ''}`}
                      aria-pressed={fav}
                      aria-label={
                        fav
                          ? `Tirar ${name} dos favoritos`
                          : `Favoritar ${name}`
                      }
                      title={fav ? 'Tirar dos favoritos' : 'Favoritar'}
                      onClick={() => toggleFavorite(name)}
                    >
                      <Star filled={fav} />
                    </button>
                    <CopyButton value={name} />
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>

      <Panel
        title={`Favoritos (${favorites.length})`}
        actions={
          favorites.length > 0 && (
            <>
              <CopyButton value={favorites.join('\n')} label="Copiar todos" />
              <button
                type="button"
                className="btn btn-ghost !min-h-9 !px-3 text-sm"
                onClick={() => setFavorites([])}
              >
                Limpar
              </button>
            </>
          )
        }
      >
        {favorites.length === 0 ? (
          <p className="text-sm text-muted">
            Toque na estrela de um nome para guardá-lo aqui. Os favoritos ficam
            só nesta aba e somem quando você fechá-la.
          </p>
        ) : (
          <ul className="flex flex-wrap gap-2" aria-live="polite">
            {favorites.map((name) => (
              <li
                key={name}
                className="flex items-center gap-1 rounded-full border border-line bg-bg py-1 pr-1 pl-3 text-sm"
              >
                <span>{name}</span>
                <button
                  type="button"
                  className="rounded-full px-2 py-0.5 text-muted hover:text-danger"
                  aria-label={`Remover ${name} dos favoritos`}
                  onClick={() => toggleFavorite(name)}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
