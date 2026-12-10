import { useRef, useState } from 'react';
import { useSearchShortcuts } from '../../hooks/useSearchShortcuts';
import { onLinkClick } from '../../lib/router';
import { strings as t } from '../../strings';
import { categories } from '../../tools/catalog';
import { homeHref } from '../Home/filters';
import { MobileMenu } from './MobileMenu';
import { SocialIcons } from './SocialIcons';
import { ToolSearch } from './ToolSearch';

const isVisible = (element: HTMLElement | null) =>
  !!element && element.getClientRects().length > 0;

/** Navbar da família: logo à esquerda, categorias e busca no meio, redes sociais à direita. */
export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const desktopSearch = useRef<HTMLInputElement>(null);
  const mobileSearch = useRef<HTMLInputElement>(null);

  useSearchShortcuts(() => {
    if (isVisible(desktopSearch.current)) {
      desktopSearch.current?.focus();
      return;
    }
    // Tela estreita: a busca mora no menu mobile.
    setMenuOpen(true);
    requestAnimationFrame(() => mobileSearch.current?.focus());
  });

  return (
    <nav
      aria-label="Principal"
      className="fixed top-0 right-0 left-0 z-50 border-b border-line/60 bg-bg/80 backdrop-blur-sm"
    >
      <div className="relative mx-auto flex max-w-6xl items-center gap-4 py-3 lg:gap-6 pr-[96px] pl-4 sm:pl-6 2xl:pr-6">
        <a
          href="/"
          onClick={onLinkClick}
          aria-label={t.brand}
          className="font-mono text-xl font-bold tracking-tight no-underline transition-opacity hover:opacity-80 md:text-2xl"
        >
          <span className="gradient-text">{t.brand}</span>
          <span className="logo-cursor" aria-hidden="true">
            _
          </span>
        </a>

        <ul className="m-0 hidden list-none items-center gap-1 p-0 xl:flex">
          {categories.map((category) => (
            <li key={category.id}>
              <a
                href={homeHref({ categoria: category.id })}
                data-scroll-to="todas"
                onClick={onLinkClick}
                className="whitespace-nowrap rounded-lg px-2 py-1.5 text-sm text-muted transition-colors hover:bg-surface hover:text-cyan"
              >
                {category.name}
              </a>
            </li>
          ))}
        </ul>

        <ToolSearch
          id="busca-global"
          inputRef={desktopSearch}
          className="ml-auto hidden w-52 min-w-36 shrink md:block xl:w-48 2xl:w-56"
        />

        <div className="hidden items-center md:flex">
          <SocialIcons />
        </div>

        <div className="ml-auto md:hidden">
          <MobileMenu
            isOpen={menuOpen}
            onOpenChange={setMenuOpen}
            searchRef={mobileSearch}
          />
        </div>
      </div>
    </nav>
  );
}
