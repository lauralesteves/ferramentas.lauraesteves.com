import { type MouseEvent, useSyncExternalStore } from 'react';

/**
 * Roteador mínimo sobre a History API: o site só tem `/` e `/<slug>`. A home
 * também guarda a busca em `location.search` (`/?q=pdf&categoria=arquivos`).
 */

/** Como a URL mudou por último: carga da página, link, troca de busca ou voltar/avançar. */
export type NavigationType = 'load' | 'push' | 'replace' | 'pop';

let lastNavigation: NavigationType = 'load';

export const getNavigationType = (): NavigationType => lastNavigation;

const listeners = new Set<() => void>();

const emit = () => {
  for (const listener of listeners) listener();
};

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    lastNavigation = 'pop';
    emit();
  });
  // Hash trocado à mão na barra de endereço (ex.: `/#design`, dos links antigos).
  window.addEventListener('hashchange', emit);
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const getPath = () => window.location.pathname;
const getSearch = () => window.location.search;
const getHash = () => window.location.hash;

export function usePath(): string {
  return useSyncExternalStore(subscribe, getPath, () => '/');
}

/** `location.search` atual (`?q=…`), atualizado sem recarregar a página. */
export function useSearch(): string {
  return useSyncExternalStore(subscribe, getSearch, () => '');
}

/** `location.hash` atual (`#…`). */
export function useHash(): string {
  return useSyncExternalStore(subscribe, getHash, () => '');
}

/**
 * Troca o `?…` da página atual sem criar entrada no histórico (para a busca
 * enquanto se digita). Descarta o hash.
 */
export function replaceSearch(search: string) {
  const { pathname, search: current, hash } = window.location;
  if (search === current && !hash) return;
  window.history.replaceState(window.history.state, '', `${pathname}${search}`);
  lastNavigation = 'replace';
  emit();
}

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Rola até o elemento com esse id (suave só se a pessoa não pediu menos movimento). */
export function scrollToId(id: string, smooth = false) {
  document.getElementById(id)?.scrollIntoView({
    behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'auto',
  });
}

/**
 * Vai para `to` (`/slug`, `/?categoria=x`, `/#x`). Rola até o hash ou até
 * `scrollTo` (id de um elemento) quando houver; senão volta ao topo ao trocar
 * de página.
 */
export function navigate(to: string, scrollTo?: string) {
  const url = new URL(to, window.location.href);
  const samePage = url.pathname === window.location.pathname;
  if (url.href !== window.location.href) {
    window.history.pushState(
      null,
      '',
      `${url.pathname}${url.search}${url.hash}`,
    );
  }
  lastNavigation = 'push';
  emit();
  const target = scrollTo ?? (url.hash ? url.hash.slice(1) : '');
  if (target) {
    // Espera o React desenhar a página nova antes de procurar o alvo.
    requestAnimationFrame(() => scrollToId(target, samePage));
  } else if (!samePage) {
    window.scrollTo(0, 0);
  }
}

/**
 * onClick para `<a href>` internos: navega sem recarregar, respeitando
 * ctrl/cmd+clique. `data-scroll-to="<id>"` no link rola até esse elemento.
 */
export function onLinkClick(event: MouseEvent<HTMLAnchorElement>) {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return;
  }
  const href = event.currentTarget.getAttribute('href');
  if (!href?.startsWith('/')) return;
  event.preventDefault();
  navigate(href, event.currentTarget.dataset.scrollTo);
}
