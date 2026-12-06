import { strings as t } from '../../strings';

/** Placeholder de toda ferramenta ainda não implementada. */
export default function ComingSoon() {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-surface p-8 text-center">
      <p className="font-title text-xl font-bold gradient-text">
        {t.comingSoon.title}
      </p>
      <p className="mt-2 text-muted">{t.comingSoon.body}</p>
    </div>
  );
}
