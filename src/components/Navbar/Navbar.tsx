import { onLinkClick } from '../../lib/router';
import { strings as t } from '../../strings';
import { categories } from '../../tools/catalog';
import { MobileMenu } from './MobileMenu';
import { SocialIcons } from './SocialIcons';

/** Navbar da família: logo à esquerda, categorias no meio, redes sociais à direita. */
export function Navbar() {
  return (
    <nav
      aria-label="Principal"
      className="fixed top-0 right-0 left-0 z-50 border-b border-line/60 bg-bg/80 backdrop-blur-sm"
    >
      <div className="relative mx-auto flex max-w-6xl items-center gap-6 py-3 pr-[96px] pl-4 sm:pl-6 2xl:pr-6">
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

        <ul className="m-0 hidden list-none items-center gap-1 p-0 lg:flex">
          {categories.map((category) => (
            <li key={category.id}>
              <a
                href={`/#${category.id}`}
                onClick={onLinkClick}
                className="rounded-lg px-2.5 py-1.5 text-sm text-muted transition-colors hover:bg-surface hover:text-cyan"
              >
                {category.name}
              </a>
            </li>
          ))}
        </ul>

        <div className="ml-auto hidden items-center md:flex">
          <SocialIcons />
        </div>

        <div className="ml-auto md:hidden">
          <MobileMenu />
        </div>
      </div>
    </nav>
  );
}
