import { useEffect, useRef } from 'react';

const NON_TEXT_INPUTS = new Set([
  'button',
  'checkbox',
  'color',
  'file',
  'image',
  'radio',
  'range',
  'reset',
  'submit',
]);

/** O foco está num lugar onde `/` é texto (campo, área de texto, editor)? */
export function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  if (target instanceof HTMLTextAreaElement) return true;
  if (target instanceof HTMLSelectElement) return true;
  if (target instanceof HTMLInputElement) {
    return !NON_TEXT_INPUTS.has(target.type);
  }
  return false;
}

/**
 * Atalhos da busca, ignorados enquanto se digita em outro campo:
 * `/` foca a busca da home (`#busca`) quando ela está na tela, senão a busca
 * da navbar; `Ctrl+K` / `Cmd+K` sempre focam a busca da navbar.
 */
export function useSearchShortcuts(focusNavbarSearch: () => void) {
  const focusRef = useRef(focusNavbarSearch);
  focusRef.current = focusNavbarSearch;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return;
      const commandK =
        event.key.toLowerCase() === 'k' &&
        (event.metaKey || event.ctrlKey) &&
        !event.altKey &&
        !event.shiftKey;
      const slash = event.key === '/' && !event.metaKey && !event.ctrlKey;
      if (!commandK && !slash) return;
      if (isEditable(event.target)) return;
      event.preventDefault();
      const home = slash ? document.getElementById('busca') : null;
      if (home) {
        home.focus();
        home.scrollIntoView({ block: 'center' });
      } else {
        focusRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
