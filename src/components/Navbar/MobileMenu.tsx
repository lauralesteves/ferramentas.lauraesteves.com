import type { MouseEvent, Ref } from 'react';
import { onLinkClick } from '../../lib/router';
import { strings as t } from '../../strings';
import { categories } from '../../tools/catalog';
import { homeHref } from '../Home/filters';
import { SocialIcons } from './SocialIcons';
import { ToolSearch } from './ToolSearch';

function HamburgerIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className="h-6 w-6"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M3 6.75A.75.75 0 0 1 3.75 6h16.5a.75.75 0 0 1 0 1.5H3.75A.75.75 0 0 1 3 6.75ZM3 12a.75.75 0 0 1 .75-.75h16.5a.75.75 0 0 1 0 1.5H3.75A.75.75 0 0 1 3 12Zm0 5.25a.75.75 0 0 1 .75-.75h16.5a.75.75 0 0 1 0 1.5H3.75a.75.75 0 0 1-.75-.75Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className="h-6 w-6"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M5.47 5.47a.75.75 0 0 1 1.06 0L12 10.94l5.47-5.47a.75.75 0 1 1 1.06 1.06L13.06 12l5.47 5.47a.75.75 0 1 1-1.06 1.06L12 13.06l-5.47 5.47a.75.75 0 0 1-1.06-1.06L10.94 12 5.47 6.53a.75.75 0 0 1 0-1.06Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

interface Props {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  /** Campo da busca do menu, para o atalho `/` / `Ctrl+K` focar. */
  searchRef?: Ref<HTMLInputElement>;
}

export function MobileMenu({ isOpen, onOpenChange, searchRef }: Props) {
  const setIsOpen = onOpenChange;

  const follow = (event: MouseEvent<HTMLAnchorElement>) => {
    setIsOpen(false);
    onLinkClick(event);
  };

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 text-text"
        aria-expanded={isOpen}
        aria-controls="mobile-menu"
        aria-label={isOpen ? t.menu.close : t.menu.open}
      >
        {isOpen ? <CloseIcon /> : <HamburgerIcon />}
      </button>

      <div
        id="mobile-menu"
        hidden={!isOpen}
        className="absolute top-full right-0 left-0 border-b border-line bg-bg/95 backdrop-blur-sm"
      >
        <div className="flex flex-col gap-4 px-6 py-5">
          <ToolSearch
            id="busca-menu"
            inline
            inputRef={searchRef}
            onNavigate={() => setIsOpen(false)}
          />
          <p className="text-xs uppercase tracking-wide text-muted">
            {t.menu.categories}
          </p>
          <ul className="m-0 grid list-none grid-cols-2 gap-2 p-0">
            {categories.map((category) => (
              <li key={category.id}>
                <a
                  href={homeHref({ categoria: category.id })}
                  data-scroll-to="todas"
                  onClick={follow}
                  className="block rounded-lg border border-line px-3 py-2 text-sm text-text hover:border-cyan hover:text-cyan"
                >
                  {category.name}
                </a>
              </li>
            ))}
          </ul>
          <SocialIcons />
        </div>
      </div>
    </div>
  );
}
