import { type MouseEvent, useSyncExternalStore } from 'react';

/** Roteador mínimo sobre a History API: o site só tem `/` e `/<slug>`. */

const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener('popstate', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('popstate', listener);
  };
};

const getPath = () => window.location.pathname;

export function usePath(): string {
  return useSyncExternalStore(subscribe, getPath, () => '/');
}

export function navigate(to: string) {
  const [path, hash] = to.split('#');
  if (path === window.location.pathname && hash !== undefined) {
    window.history.pushState(null, '', to);
    document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
    return;
  }
  window.history.pushState(null, '', to);
  for (const listener of listeners) listener();
  if (hash) {
    requestAnimationFrame(() =>
      document.getElementById(hash)?.scrollIntoView(),
    );
  } else {
    window.scrollTo(0, 0);
  }
}

/** onClick para `<a href>` internos: navega sem recarregar, respeitando ctrl/cmd+clique. */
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
  navigate(href);
}
