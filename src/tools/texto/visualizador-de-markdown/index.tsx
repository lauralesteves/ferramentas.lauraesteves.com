import DOMPurify from 'dompurify';
import { useDeferredValue, useId, useMemo, useState } from 'react';
import { CopyButton, Field, Panel, Segmented } from '../../../components/ui';
import { downloadText } from '../../../lib/download';
import { buildHtmlDocument, extractTitle, renderMarkdown } from './lib';

const SAMPLE = `# Título do documento

Escreva **Markdown** à esquerda e veja a prévia ao vivo. Dá pra usar *itálico*,
~~riscado~~, \`código\` e [links](https://lauraesteves.com).

## Listas

- Itens com hífen
- [x] Tarefas feitas
- [ ] Tarefas pendentes

1. Listas numeradas
2. Também funcionam

> Citações ficam assim.

\`\`\`js
const soma = (a, b) => a + b;
\`\`\`

| Ingrediente | Quantidade |
|-|-:|
| Farinha | 500 g |
| Leite | 250 mL |
`;

const PROSE = [
  'text-text leading-relaxed break-words',
  '[&_h1]:mt-6 [&_h1]:mb-3 [&_h1]:text-3xl [&_h1]:font-bold',
  '[&_h2]:mt-6 [&_h2]:mb-2 [&_h2]:text-2xl [&_h2]:font-bold',
  '[&_h3]:mt-5 [&_h3]:mb-2 [&_h3]:text-xl [&_h3]:font-bold',
  '[&_h4]:mt-4 [&_h4]:mb-2 [&_h4]:font-bold',
  '[&_p]:my-3 [&_a]:text-cyan [&_a]:underline',
  '[&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:my-1',
  '[&_li:has(>input)]:list-none [&_li>input]:mr-2',
  '[&_blockquote]:my-3 [&_blockquote]:border-l-4 [&_blockquote]:border-purple [&_blockquote]:pl-4 [&_blockquote]:text-muted',
  '[&_code]:rounded [&_code]:bg-surface-2 [&_code]:px-1 [&_code]:font-mono [&_code]:text-sm',
  '[&_pre]:my-3 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:bg-surface-2 [&_pre]:p-4 [&_pre_code]:bg-transparent [&_pre_code]:p-0',
  '[&_table]:my-3 [&_table]:block [&_table]:overflow-x-auto [&_th]:border [&_th]:border-line [&_th]:bg-surface-2 [&_th]:px-3 [&_th]:py-1.5 [&_td]:border [&_td]:border-line [&_td]:px-3 [&_td]:py-1.5',
  '[&_hr]:my-6 [&_hr]:border-line [&_img]:max-w-full [&_img]:rounded-lg',
  '[&>*:first-child]:mt-0',
].join(' ');

type View = 'ambos' | 'editar' | 'previa';

export default function VisualizadorDeMarkdown() {
  const id = useId();
  const [source, setSource] = useState(SAMPLE);
  const [view, setView] = useState<View>('ambos');
  const deferred = useDeferredValue(source);

  const html = useMemo(
    () =>
      DOMPurify.sanitize(renderMarkdown(deferred), {
        USE_PROFILES: { html: true },
      }),
    [deferred],
  );
  const title = extractTitle(deferred);
  const fileBase =
    title
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'documento';

  const openFile = async (file: File | undefined) => {
    if (!file) return;
    setSource(await file.text());
  };

  const showEditor = view !== 'previa';
  const showPreview = view !== 'editar';

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented
          label="Exibição"
          value={view}
          onChange={setView}
          options={[
            { value: 'ambos', label: 'Lado a lado' },
            { value: 'editar', label: 'Só editor' },
            { value: 'previa', label: 'Só prévia' },
          ]}
        />
        <div className="flex flex-wrap gap-2">
          <label className="btn btn-ghost !min-h-9 !px-3 text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-cyan">
            Abrir .md
            <input
              type="file"
              accept=".md,.markdown,.txt,text/markdown,text/plain"
              className="sr-only"
              onChange={(e) => {
                openFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
          <CopyButton value={html} label="Copiar HTML" />
          <button
            type="button"
            className="btn btn-ghost !min-h-9 !px-3 text-sm"
            onClick={() =>
              downloadText(source, `${fileBase}.md`, 'text/markdown')
            }
          >
            Baixar .md
          </button>
          <button
            type="button"
            className="btn btn-primary !min-h-9 !px-3 text-sm"
            onClick={() =>
              downloadText(
                buildHtmlDocument(html, title),
                `${fileBase}.html`,
                'text/html',
              )
            }
          >
            Baixar HTML
          </button>
        </div>
      </div>

      <div className={`grid gap-4 ${view === 'ambos' ? 'lg:grid-cols-2' : ''}`}>
        {showEditor && (
          <Panel
            title="Markdown"
            actions={
              <button
                type="button"
                className="btn btn-ghost !min-h-9 !px-3 text-sm"
                disabled={source === ''}
                onClick={() => setSource('')}
              >
                Limpar
              </button>
            }
          >
            <Field label="Texto em Markdown" htmlFor={`${id}-md`}>
              <textarea
                id={`${id}-md`}
                className="input min-h-[28rem] font-mono text-sm"
                spellCheck={false}
                value={source}
                onChange={(e) => setSource(e.target.value)}
              />
            </Field>
          </Panel>
        )}
        {showPreview && (
          <Panel title="Prévia">
            <section
              className={`${PROSE} min-h-[28rem] rounded-xl border border-line bg-bg p-4`}
              aria-label="Prévia do Markdown"
              // biome-ignore lint/security/noDangerouslySetInnerHtml: HTML escapado no parser e sanitizado com DOMPurify
              dangerouslySetInnerHTML={{ __html: html }}
            />
          </Panel>
        )}
      </div>
      <p className="text-xs text-muted">
        HTML escrito dentro do Markdown aparece como texto e links com
        javascript: são desativados. O arquivo aberto nunca sai do seu
        navegador.
      </p>
    </div>
  );
}
