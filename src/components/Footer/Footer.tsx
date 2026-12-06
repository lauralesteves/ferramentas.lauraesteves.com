import { LAURA_URL } from '../../config';
import { onLinkClick } from '../../lib/router';
import { strings as t } from '../../strings';
import { categories } from '../../tools/catalog';

const currentYear = new Date().getFullYear();

/** Rodapé da família (tagline, © e assinatura), com as categorias e a nota de privacidade. */
export function Footer() {
  return (
    <footer className="mt-16 border-t border-line bg-bg/85 px-4 py-8 text-center text-sm text-text">
      <ul className="m-0 mb-5 flex list-none flex-wrap justify-center gap-x-4 gap-y-2 p-0">
        {categories.map((category) => (
          <li key={category.id}>
            <a
              href={`/#${category.id}`}
              onClick={onLinkClick}
              className="text-muted transition-colors hover:text-cyan"
            >
              {category.name}
            </a>
          </li>
        ))}
      </ul>
      <p className="mx-auto mb-5 max-w-xl text-xs text-muted">
        {t.footer.privacy}
      </p>
      <p className="font-bold uppercase">{t.footer.tagline}</p>
      <p>
        &copy; {currentYear} | {t.footer.madeWith}{' '}
        <a
          href={LAURA_URL}
          target="_blank"
          className="font-bold transition-opacity hover:opacity-80"
          rel="noreferrer"
        >
          {t.footer.name}
        </a>
      </p>
    </footer>
  );
}
