import {
  type FormEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  CopyButton,
  Field,
  FileDrop,
  Panel,
  Segmented,
  Stat,
  StatGrid,
} from '../../../components/ui';
import { downloadText } from '../../../lib/download';
import { formatBytes } from '../../../lib/format';
import { onLinkClick } from '../../../lib/router';
import { findTool } from '../../catalog';
import { Notice } from '../_shared/a-ui';
import {
  CATEGORIES,
  looksLikeSpa,
  parsePageUrl,
  type Result,
  runChecks,
  SEVERITY_LABEL,
  type Severity,
  sortProblems,
} from './checks';
import { extractFacts, type PageFacts } from './extract';
import { buildReport } from './report';
import { computeScore, DISCLAIMER } from './score';

type Mode = 'colar' | 'arquivo' | 'url';
type Filter = 'all' | Severity;

type FetchState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'error'; message: string };

const MODES: { value: Mode; label: string }[] = [
  { value: 'colar', label: 'Colar HTML' },
  { value: 'arquivo', label: 'Arquivo' },
  { value: 'url', label: 'URL' },
];

const SEVERITY_STYLE: Record<Severity, string> = {
  critical: 'border-danger/40 bg-danger/10 text-danger',
  warning: 'border-amber/40 bg-amber/10 text-amber',
  tip: 'border-cyan/40 bg-cyan/10 text-cyan',
};

const scoreColor = (score: number) =>
  score >= 90
    ? 'text-green'
    : score >= 70
      ? 'text-cyan'
      : score >= 50
        ? 'text-amber'
        : 'text-danger';

const barColor = (score: number) =>
  score >= 90
    ? 'bg-green'
    : score >= 70
      ? 'bg-cyan'
      : score >= 50
        ? 'bg-amber'
        : 'bg-danger';

const categoryLabel = (key: Result['category']) =>
  CATEGORIES.find((c) => c.key === key)?.label ?? key;

/** Valor atrasado: recalcula só quando a pessoa para de digitar. */
function useDebounced<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

const truncate = (text: string, max: number) =>
  [...text].length > max
    ? `${[...text]
        .slice(0, max - 1)
        .join('')
        .trimEnd()}…`
    : text;

function GooglePreview({ facts, url }: { facts: PageFacts; url: string }) {
  const title = facts.titles[0] ?? '';
  const description =
    facts.metas.find((m) => m.key === 'description')?.content ?? '';
  const page = parsePageUrl(url) ?? parsePageUrl(facts.canonicals[0]);
  const shownUrl = page
    ? [page.hostname, ...page.pathname.split('/').filter(Boolean)].join(' › ')
    : 'seu-site.com.br';
  return (
    <Panel title="Prévia no Google">
      <div className="rounded-xl border border-line bg-bg p-4">
        <p className="truncate text-xs text-muted">{shownUrl}</p>
        <p className="mt-1 text-lg leading-snug text-cyan">
          {title ? truncate(title, 60) : 'Sem título'}
        </p>
        <p className="mt-1 text-sm text-text">
          {description
            ? truncate(description, 160)
            : 'Sem meta description. O Google vai escolher um trecho da página.'}
        </p>
      </div>
      <p className="mt-2 text-xs text-muted">
        É uma aproximação: o Google corta pelo tamanho em pixels e às vezes
        reescreve título e descrição.
      </p>
    </Panel>
  );
}

function ToolLink({ slug }: { slug?: string }) {
  const tool = slug ? findTool(slug) : undefined;
  if (!tool) return null;
  return (
    <p className="m-0 text-sm">
      Ferramenta que ajuda:{' '}
      <a href={`/${tool.slug}`} onClick={onLinkClick} className="link">
        {tool.name}
      </a>
    </p>
  );
}

function Items({ items }: { items?: string[] }) {
  if (!items?.length) return null;
  return (
    <ul className="m-0 flex flex-col gap-1 pl-5 text-xs text-muted">
      {items.map((item, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: itens podem se repetir
        <li key={i} className="break-all font-mono">
          {item}
        </li>
      ))}
    </ul>
  );
}

function Problem({ result }: { result: Result }) {
  return (
    <li className="flex flex-col gap-2 rounded-xl border border-line bg-bg p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`rounded-md border px-2 py-0.5 text-xs font-bold ${SEVERITY_STYLE[result.severity]}`}
        >
          {SEVERITY_LABEL[result.severity]}
        </span>
        <span className="text-xs text-muted">
          {categoryLabel(result.category)}
        </span>
      </div>
      <h3 className="m-0 text-sm font-bold text-text">{result.title}</h3>
      <p className="m-0 text-sm">
        <span className="font-medium text-muted">O que encontramos: </span>
        {result.found}
      </p>
      <Items items={result.items} />
      {result.fix && (
        <p className="m-0 text-sm">
          <span className="font-medium text-muted">Como corrigir: </span>
          {result.fix}
        </p>
      )}
      <ToolLink slug={result.tool} />
    </li>
  );
}

export default function VerificadorDeSeo() {
  const id = useId();
  const [mode, setMode] = useState<Mode>('colar');
  const [pasted, setPasted] = useState('');
  const [file, setFile] = useState<{ name: string; html: string } | null>(null);
  const [fetched, setFetched] = useState('');
  const [url, setUrl] = useState('');
  const [keyword, setKeyword] = useState('');
  const [fetchState, setFetchState] = useState<FetchState>({ kind: 'idle' });
  const [corsFailed, setCorsFailed] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => controller.current?.abort(), []);

  const source =
    mode === 'colar'
      ? pasted
      : mode === 'arquivo'
        ? (file?.html ?? '')
        : fetched;
  const html = useDebounced(source);
  const debouncedUrl = useDebounced(url);
  const debouncedKeyword = useDebounced(keyword);

  const facts = useMemo(
    () => (html.trim() ? extractFacts(html) : null),
    [html],
  );
  const results = useMemo(
    () =>
      facts
        ? runChecks({ facts, url: debouncedUrl, keyword: debouncedKeyword })
        : [],
    [facts, debouncedUrl, debouncedKeyword],
  );
  const score = useMemo(() => computeScore(results), [results]);
  const problems = useMemo(() => sortProblems(results), [results]);
  const passed = results.filter((r) => r.status === 'pass');
  const shown =
    filter === 'all' ? problems : problems.filter((p) => p.severity === filter);
  const report = useMemo(
    () =>
      facts
        ? buildReport({
            results,
            score,
            url: debouncedUrl,
            keyword: debouncedKeyword,
          })
        : '',
    [facts, results, score, debouncedUrl, debouncedKeyword],
  );

  const analyzeUrl = async (event: FormEvent) => {
    event.preventDefault();
    const page = parsePageUrl(url);
    if (!page) {
      setFetchState({
        kind: 'error',
        message: 'Informe um endereço http ou https válido.',
      });
      return;
    }
    controller.current?.abort();
    const ctrl = new AbortController();
    controller.current = ctrl;
    const timer = setTimeout(() => ctrl.abort(), 20000);
    setFetchState({ kind: 'loading' });
    setCorsFailed(false);
    try {
      const response = await fetch(page.href, {
        signal: ctrl.signal,
        credentials: 'omit',
        redirect: 'follow',
      });
      if (ctrl !== controller.current) return;
      if (!response.ok) {
        setFetchState({
          kind: 'error',
          message: `O site respondeu com o status ${response.status}. Confira o endereço ou cole o HTML.`,
        });
        return;
      }
      const text = await response.text();
      if (ctrl !== controller.current) return;
      setFetched(text);
      setFetchState({ kind: 'idle' });
    } catch (error) {
      if (ctrl !== controller.current) return;
      if ((error as Error).name === 'AbortError') {
        setFetchState({
          kind: 'error',
          message:
            'O site demorou demais para responder. Tente de novo ou cole o HTML.',
        });
        return;
      }
      // Falha de rede sem status: quase sempre é CORS.
      setFetchState({ kind: 'idle' });
      setCorsFailed(true);
      setMode('colar');
    } finally {
      clearTimeout(timer);
    }
  };

  const filters: { value: Filter; label: string }[] = [
    { value: 'all', label: `Todos (${problems.length})` },
    { value: 'critical', label: `Críticos (${score.counts.critical})` },
    { value: 'warning', label: `Avisos (${score.counts.warning})` },
    { value: 'tip', label: `Dicas (${score.counts.tip})` },
  ];

  return (
    <div className="flex flex-col gap-4">
      <Panel>
        <div className="flex flex-col gap-4">
          <Segmented
            label="Como enviar a página"
            value={mode}
            options={MODES}
            onChange={(m) => {
              setMode(m);
              setFetchState({ kind: 'idle' });
            }}
          />

          <form
            onSubmit={mode === 'url' ? analyzeUrl : (e) => e.preventDefault()}
            className="grid gap-3 sm:grid-cols-2"
          >
            <Field
              label={
                mode === 'url' ? 'URL da página' : 'URL da página (opcional)'
              }
              htmlFor={`${id}-url`}
              hint={
                mode === 'url'
                  ? undefined
                  : 'Libera os testes de HTTPS, URL limpa e links internos.'
              }
            >
              <input
                id={`${id}-url`}
                className="input"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://exemplo.com.br/pagina"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                inputMode="url"
              />
            </Field>
            <Field label="Palavra-chave (opcional)" htmlFor={`${id}-kw`}>
              <input
                id={`${id}-kw`}
                className="input"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="ex.: bolo de cenoura"
                autoComplete="off"
              />
            </Field>
            {mode === 'url' && (
              <div className="flex flex-col gap-2 sm:col-span-2">
                <div>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={fetchState.kind === 'loading' || !url.trim()}
                  >
                    {fetchState.kind === 'loading' ? 'Analisando…' : 'Analisar'}
                  </button>
                </div>
                <p className="m-0 text-xs text-muted">
                  O navegador busca a página direto no site informado, sem
                  passar por servidor nosso. A maioria dos sites bloqueia isso
                  (CORS); nesse caso, cole o HTML.
                </p>
              </div>
            )}
          </form>

          <div aria-live="polite">
            {fetchState.kind === 'error' && (
              <Notice tone="error" title="Não deu certo">
                {fetchState.message}
              </Notice>
            )}
            {corsFailed && mode === 'colar' && (
              <Notice
                tone="warn"
                title="O site não deixou o navegador ler a página"
              >
                Por segurança (CORS), o navegador só lê outro site se ele
                permitir, e este não permite. Abra a página, veja o código-fonte
                (Ctrl+U, ou Cmd+Option+U no Mac), copie tudo e cole abaixo. A
                URL e a palavra-chave continuam valendo.
              </Notice>
            )}
          </div>

          {mode === 'colar' && (
            <Field
              label="HTML da página"
              htmlFor={`${id}-html`}
              hint="Abra a página, aperte Ctrl+U (Cmd+Option+U no Mac), copie tudo e cole aqui. O HTML não sai do seu navegador."
            >
              <textarea
                id={`${id}-html`}
                className="input min-h-48 font-mono text-xs"
                value={pasted}
                onChange={(e) => setPasted(e.target.value)}
                placeholder="<!doctype html>…"
                spellCheck={false}
              />
            </Field>
          )}
          {mode === 'arquivo' && (
            <div className="flex flex-col gap-2">
              <FileDrop
                accept=".html,.htm,text/html"
                label="Solte um arquivo .html ou clique para escolher"
                hint="O arquivo é lido no seu navegador."
                onFiles={async ([f]) => {
                  setFile({ name: f.name, html: await f.text() });
                }}
              />
              {file && (
                <p className="m-0 text-sm text-muted">
                  {file.name} (
                  {formatBytes(new TextEncoder().encode(file.html).length)})
                </p>
              )}
            </div>
          )}
        </div>
      </Panel>

      {facts && looksLikeSpa(facts) && (
        <Notice tone="warn" title="Quase nenhum texto no HTML">
          A página parece montada por JavaScript no navegador (SPA): o
          código-fonte tem pouco texto e vários scripts. Muitos robôs veem só
          isso. Considere renderizar no servidor ou gerar páginas estáticas.
        </Notice>
      )}

      {facts && (
        <>
          <Panel title="Resumo">
            <div aria-live="polite" className="flex flex-col gap-4">
              <div className="flex flex-wrap items-end gap-4">
                <p
                  className={`m-0 font-title text-6xl font-bold ${scoreColor(score.overall)}`}
                >
                  {score.overall}
                  <span className="text-2xl text-muted">/100</span>
                </p>
                <p className="m-0 pb-2 text-lg font-bold text-text">
                  {score.band}
                </p>
              </div>
              <StatGrid>
                <Stat label="Críticos" value={score.counts.critical} />
                <Stat label="Avisos" value={score.counts.warning} />
                <Stat label="Dicas" value={score.counts.tip} />
                <Stat label="Aprovados" value={score.counts.passed} />
              </StatGrid>
              <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2">
                {score.categories.map((c) => (
                  <li
                    key={c.key}
                    className="rounded-xl border border-line bg-bg p-3"
                  >
                    <div className="flex justify-between text-sm">
                      <span className="text-text">{c.label}</span>
                      <span
                        className={
                          c.score === null ? 'text-muted' : scoreColor(c.score)
                        }
                      >
                        {c.score === null ? 'n/a' : `${c.score}/100`}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2">
                      {c.score !== null && (
                        <div
                          className={`h-full ${barColor(c.score)}`}
                          style={{ width: `${c.score}%` }}
                        />
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </Panel>

          <GooglePreview facts={facts} url={debouncedUrl} />

          <Panel
            title="Problemas"
            actions={
              <>
                <CopyButton value={report} label="Copiar relatório" />
                <button
                  type="button"
                  className="btn btn-ghost !min-h-9 !px-3 text-sm"
                  onClick={() =>
                    downloadText(report, 'relatorio-seo.md', 'text/markdown')
                  }
                >
                  Baixar .md
                </button>
              </>
            }
          >
            <div className="flex flex-col gap-3">
              <Segmented
                label="Filtrar por gravidade"
                value={filter}
                options={filters}
                onChange={setFilter}
              />
              {shown.length ? (
                <ul className="m-0 flex list-none flex-col gap-3 p-0">
                  {shown.map((r) => (
                    <Problem key={r.id} result={r} />
                  ))}
                </ul>
              ) : (
                <p className="m-0 text-sm text-muted">
                  Nenhum problema nesta gravidade.
                </p>
              )}
            </div>
          </Panel>

          <Panel>
            <details>
              <summary className="cursor-pointer font-bold text-text">
                {passed.length} testes aprovados
              </summary>
              <ul className="m-0 mt-3 flex list-none flex-col gap-2 p-0">
                {passed.map((r) => (
                  <li
                    key={r.id}
                    className="rounded-xl border border-line bg-bg p-3 text-sm"
                  >
                    <p className="m-0">
                      <span className="text-green">✓</span>{' '}
                      <span className="font-medium text-text">{r.title}</span>{' '}
                      <span className="text-xs text-muted">
                        ({categoryLabel(r.category)})
                      </span>
                    </p>
                    <p className="m-0 mt-1 text-muted">{r.found}</p>
                    <Items items={r.items} />
                  </li>
                ))}
              </ul>
            </details>
          </Panel>

          <p className="m-0 text-xs text-muted">{DISCLAIMER}</p>
        </>
      )}
    </div>
  );
}
