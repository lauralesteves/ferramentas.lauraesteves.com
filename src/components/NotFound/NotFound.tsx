import { usePageMeta } from '../../hooks/usePageMeta';
import { onLinkClick } from '../../lib/router';
import { strings as t } from '../../strings';

export function NotFound({ path }: { path: string }) {
  usePageMeta(`${t.notFound.title} | ${t.siteName}`, t.notFound.body, path);
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="gradient-text font-title text-7xl font-extrabold">404</p>
      <h1 className="mt-4 text-2xl font-bold">{t.notFound.title}</h1>
      <p className="mt-2 text-muted">{t.notFound.body}</p>
      <a href="/" onClick={onLinkClick} className="btn btn-primary mt-8">
        {t.notFound.cta}
      </a>
    </div>
  );
}
