import { type CategoryId, categories } from '../../tools/catalog';

/** Estado da busca da home que vai para a URL: `/?q=pdf&categoria=arquivos`. */
export interface HomeFilters {
  q: string;
  categoria: CategoryId | null;
}

export const emptyFilters: HomeFilters = { q: '', categoria: null };

/** Id de categoria escrito no hash (`#design`), tolerando `%` malformado. */
function hashValue(hash: string): string {
  const raw = hash.replace(/^#/, '');
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export const isCategoryId = (value: string): value is CategoryId =>
  categories.some((category) => category.id === value);

/**
 * Lê `?q=` e `?categoria=` de `location.search`. Categoria desconhecida é
 * ignorada. Sem `?categoria=`, um hash com o id de uma categoria (`/#design`,
 * dos links antigos) vira o mesmo filtro.
 */
export function parseFilters(search: string, hash = ''): HomeFilters {
  const params = new URLSearchParams(search);
  const q = params.get('q') ?? '';
  const fromParam = params.get('categoria') ?? '';
  const fromHash = hashValue(hash);
  const categoria = isCategoryId(fromParam)
    ? fromParam
    : !params.has('categoria') && isCategoryId(fromHash)
      ? fromHash
      : null;
  return { q, categoria };
}

/** Hash de link antigo (`#design`) que deve virar `?categoria=design`. */
export const isLegacyCategoryHash = (hash: string): boolean =>
  isCategoryId(hashValue(hash));

/**
 * Monta o `?q=…&categoria=…` (ou `''` sem filtro). A busca vai como foi
 * digitada, com espaços, para não comer o espaço entre duas palavras; só
 * some da URL quando está em branco.
 */
export function serializeFilters({ q, categoria }: HomeFilters): string {
  const params = new URLSearchParams();
  if (q.trim()) params.set('q', q);
  if (categoria) params.set('categoria', categoria);
  const search = params.toString();
  return search ? `?${search}` : '';
}

/** Link para a home com os filtros aplicados. */
export const homeHref = (filters: Partial<HomeFilters>): string =>
  `/${serializeFilters({ ...emptyFilters, ...filters })}`;
