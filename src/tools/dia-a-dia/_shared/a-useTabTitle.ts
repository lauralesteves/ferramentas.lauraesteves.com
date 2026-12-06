import { useEffect, useRef } from 'react';

/**
 * Mostra `title` na aba enquanto não for nulo e restaura o título original
 * da página quando voltar a nulo ou quando o componente sair da tela.
 */
export function useTabTitle(title: string | null) {
  const original = useRef<string | null>(null);

  useEffect(() => {
    if (title === null) {
      if (original.current !== null) {
        document.title = original.current;
        original.current = null;
      }
      return;
    }
    if (original.current === null) original.current = document.title;
    document.title = title;
  }, [title]);

  useEffect(
    () => () => {
      if (original.current !== null) document.title = original.current;
    },
    [],
  );
}
