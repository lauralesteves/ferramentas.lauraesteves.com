import { LAURA_URL } from '../../config';
import { strings as t } from '../../strings';

const currentYear = new Date().getFullYear();

/** Rodapé da família (fixo no fim da tela), igual ao de notas e tao.lauraesteves.com. */
export function Footer() {
  return (
    <footer className="fixed right-0 bottom-0 left-0 z-50 bg-bg/85 py-3 text-center text-sm text-white backdrop-blur-sm">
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
        </a>{' '}
        {t.footer.at}{' '}
        <a
          href="https://enkicode.com.br"
          target="_blank"
          className="font-bold transition-opacity hover:opacity-80"
          rel="noreferrer"
        >
          Enkicode
        </a>
      </p>
    </footer>
  );
}
