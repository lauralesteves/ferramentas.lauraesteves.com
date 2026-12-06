import { useId, useMemo, useState } from 'react';
import { CopyButton, Panel, Segmented } from '../../../components/ui';
import { downloadText } from '../../../lib/download';
import { WarningBox } from '../_shared/b-ui';
import {
  COMMON_LANGS,
  checkEntries,
  type HreflangEntry,
  toHtml,
  toHttpHeader,
  toSitemap,
} from './lib';

type Output = 'html' | 'header' | 'sitemap';

let next = 0;
const entry = (lang = '', url = ''): HreflangEntry => {
  next += 1;
  return { id: `h${next}`, lang, url };
};

export default function GeradorDeHreflang() {
  const id = useId();
  const [entries, setEntries] = useState<HreflangEntry[]>(() => [
    entry('pt-BR', 'https://www.exemplo.com.br/'),
    entry('en', 'https://www.exemplo.com.br/en/'),
    entry('es', 'https://www.exemplo.com.br/es/'),
    entry('x-default', 'https://www.exemplo.com.br/en/'),
  ]);
  const [output, setOutput] = useState<Output>('html');

  const check = useMemo(() => checkEntries(entries), [entries]);
  const text = useMemo(() => {
    if (output === 'html') return toHtml(entries);
    if (output === 'header') return toHttpHeader(entries);
    return toSitemap(entries);
  }, [entries, output]);

  const update = (rowId: string, patch: Partial<HreflangEntry>) =>
    setEntries((list) =>
      list.map((e) => (e.id === rowId ? { ...e, ...patch } : e)),
    );

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Versões da página">
        <datalist id={`${id}-langs`}>
          {COMMON_LANGS.map((l) => (
            <option key={l.code} value={l.code}>
              {l.label}
            </option>
          ))}
        </datalist>
        <ul className="flex flex-col gap-3">
          {entries.map((e, i) => {
            const errors = check.rowErrors[e.id];
            return (
              <li
                key={e.id}
                className="rounded-xl border border-line bg-bg p-3"
              >
                <div className="grid gap-2 sm:grid-cols-[8rem_1fr_auto] sm:items-end">
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor={`${id}-${e.id}-lang`}
                      className="text-xs text-muted"
                    >
                      Idioma {i + 1}
                    </label>
                    <input
                      id={`${id}-${e.id}-lang`}
                      className="input font-mono"
                      list={`${id}-langs`}
                      spellCheck={false}
                      placeholder="pt-BR"
                      value={e.lang}
                      aria-invalid={Boolean(errors)}
                      onChange={(ev) => update(e.id, { lang: ev.target.value })}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor={`${id}-${e.id}-url`}
                      className="text-xs text-muted"
                    >
                      Endereço {i + 1}
                    </label>
                    <input
                      id={`${id}-${e.id}-url`}
                      className="input font-mono text-sm"
                      type="url"
                      inputMode="url"
                      spellCheck={false}
                      placeholder="https://www.exemplo.com.br/"
                      value={e.url}
                      aria-invalid={Boolean(errors)}
                      onChange={(ev) => update(e.id, { url: ev.target.value })}
                    />
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    aria-label={`Remover versão ${i + 1}`}
                    disabled={entries.length <= 1}
                    onClick={() =>
                      setEntries((list) => list.filter((x) => x.id !== e.id))
                    }
                  >
                    Remover
                  </button>
                </div>
                {errors && (
                  <ul className="mt-2 text-xs text-danger" role="alert">
                    {errors.map((err) => (
                      <li key={err}>{err}</li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          className="btn btn-ghost mt-3"
          onClick={() => setEntries((list) => [...list, entry()])}
        >
          Adicionar idioma
        </button>
      </Panel>

      <div className="flex flex-col gap-4">
        <Panel
          title="Código"
          actions={
            <>
              <CopyButton value={text} />
              {output === 'sitemap' && (
                <button
                  type="button"
                  className="btn btn-primary !min-h-9 text-sm"
                  disabled={!text}
                  onClick={() =>
                    downloadText(text, 'sitemap.xml', 'application/xml')
                  }
                >
                  Baixar
                </button>
              )}
            </>
          }
        >
          <div className="flex flex-col gap-3">
            <Segmented<Output>
              label="Formato"
              value={output}
              onChange={setOutput}
              options={[
                { value: 'html', label: 'Tags HTML' },
                { value: 'header', label: 'Cabeçalho HTTP' },
                { value: 'sitemap', label: 'Sitemap XML' },
              ]}
            />
            <label htmlFor={`${id}-out`} className="sr-only">
              Código gerado
            </label>
            <textarea
              id={`${id}-out`}
              className="input min-h-72 font-mono text-sm"
              readOnly
              spellCheck={false}
              value={text}
              aria-live="polite"
            />
            <p className="text-xs text-muted">
              {output === 'html' &&
                'Coloque as tags no <head> de todas as versões, inclusive na própria página.'}
              {output === 'header' &&
                'Útil para PDFs e arquivos que não têm <head>. Configure no servidor.'}
              {output === 'sitemap' &&
                'Cada página do sitemap lista todas as versões, inclusive ela mesma.'}
            </p>
          </div>
        </Panel>
        <Panel title="Dicas">
          <div className="flex flex-col gap-2" aria-live="polite">
            {check.warnings.map((w) => (
              <WarningBox key={w}>{w}</WarningBox>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
