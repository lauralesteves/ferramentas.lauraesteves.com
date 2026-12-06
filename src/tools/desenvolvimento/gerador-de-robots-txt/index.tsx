import { useId, useMemo, useState } from 'react';
import { CopyButton, Field, Panel } from '../../../components/ui';
import { downloadText } from '../../../lib/download';
import { ErrorBox, OkBox, WarningBox } from '../_shared/b-ui';
import {
  buildRobots,
  checkRobots,
  newGroup,
  PRESETS,
  type RobotsGroup,
} from './lib';

function GroupEditor({
  group,
  index,
  canRemove,
  onChange,
  onRemove,
}: {
  group: RobotsGroup;
  index: number;
  canRemove: boolean;
  onChange: (g: RobotsGroup) => void;
  onRemove: () => void;
}) {
  const id = useId();
  const set = (key: keyof RobotsGroup) => (value: string) =>
    onChange({ ...group, [key]: value });
  return (
    <fieldset className="rounded-xl border border-line bg-bg p-4">
      <legend className="px-1 text-sm font-semibold text-text">
        Grupo {index + 1}
      </legend>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label="Robôs (User-agent)"
          htmlFor={`${id}-ua`}
          hint="Um por linha. * vale para todos."
        >
          <textarea
            id={`${id}-ua`}
            className="input !min-h-20 font-mono text-sm"
            spellCheck={false}
            value={group.userAgents}
            onChange={(e) => set('userAgents')(e.target.value)}
          />
        </Field>
        <Field
          label="Crawl-delay (segundos)"
          htmlFor={`${id}-delay`}
          hint="Opcional. Intervalo entre acessos."
        >
          <input
            id={`${id}-delay`}
            className="input font-mono"
            inputMode="decimal"
            value={group.crawlDelay}
            onChange={(e) => set('crawlDelay')(e.target.value)}
          />
        </Field>
        <Field
          label="Bloquear (Disallow)"
          htmlFor={`${id}-dis`}
          hint="Um caminho por linha."
        >
          <textarea
            id={`${id}-dis`}
            className="input !min-h-24 font-mono text-sm"
            spellCheck={false}
            placeholder="/admin/"
            value={group.disallow}
            onChange={(e) => set('disallow')(e.target.value)}
          />
        </Field>
        <Field
          label="Liberar (Allow)"
          htmlFor={`${id}-allow`}
          hint="Exceções dentro do que foi bloqueado."
        >
          <textarea
            id={`${id}-allow`}
            className="input !min-h-24 font-mono text-sm"
            spellCheck={false}
            placeholder="/admin/publico/"
            value={group.allow}
            onChange={(e) => set('allow')(e.target.value)}
          />
        </Field>
      </div>
      {canRemove && (
        <button
          type="button"
          className="btn btn-ghost mt-3 !min-h-9 text-sm"
          onClick={onRemove}
        >
          Remover grupo {index + 1}
        </button>
      )}
    </fieldset>
  );
}

export default function GeradorDeRobotsTxt() {
  const id = useId();
  const [groups, setGroups] = useState<RobotsGroup[]>(() => [
    newGroup({ disallow: '/admin/\n/carrinho/', allow: '/admin/ajuda/' }),
  ]);
  const [sitemaps, setSitemaps] = useState(
    'https://www.exemplo.com.br/sitemap.xml',
  );
  const [comment, setComment] = useState('');

  const output = useMemo(
    () => buildRobots({ groups, sitemaps, comment }),
    [groups, sitemaps, comment],
  );
  const issues = useMemo(
    () => checkRobots({ groups, sitemaps, comment }),
    [groups, sitemaps, comment],
  );

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="flex flex-col gap-4">
        <Panel title="Modelos prontos">
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className="btn btn-ghost !min-h-9 text-sm"
                onClick={() => setGroups(p.build())}
              >
                {p.label}
              </button>
            ))}
          </div>
        </Panel>
        <Panel title="Regras">
          <div className="flex flex-col gap-4">
            {groups.map((g, i) => (
              <GroupEditor
                key={g.id}
                group={g}
                index={i}
                canRemove={groups.length > 1}
                onChange={(next) =>
                  setGroups((list) =>
                    list.map((x) => (x.id === g.id ? next : x)),
                  )
                }
                onRemove={() =>
                  setGroups((list) => list.filter((x) => x.id !== g.id))
                }
              />
            ))}
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() =>
                setGroups((list) => [
                  ...list,
                  newGroup({ userAgents: 'Googlebot' }),
                ])
              }
            >
              Adicionar grupo de robôs
            </button>
          </div>
        </Panel>
        <Panel title="Extras">
          <div className="flex flex-col gap-3">
            <Field
              label="Sitemaps"
              htmlFor={`${id}-sm`}
              hint="Endereço completo, um por linha."
            >
              <textarea
                id={`${id}-sm`}
                className="input !min-h-20 font-mono text-sm"
                spellCheck={false}
                value={sitemaps}
                onChange={(e) => setSitemaps(e.target.value)}
              />
            </Field>
            <Field
              label="Comentário no topo"
              htmlFor={`${id}-cm`}
              hint="Opcional."
            >
              <input
                id={`${id}-cm`}
                className="input"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </Field>
          </div>
        </Panel>
      </div>

      <Panel
        title="robots.txt"
        actions={
          <>
            <CopyButton value={output} />
            <button
              type="button"
              className="btn btn-primary !min-h-9 text-sm"
              onClick={() => downloadText(output, 'robots.txt')}
            >
              Baixar
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <label htmlFor={`${id}-out`} className="sr-only">
            Conteúdo do robots.txt
          </label>
          <textarea
            id={`${id}-out`}
            className="input min-h-96 font-mono text-sm"
            readOnly
            spellCheck={false}
            value={output}
          />
          <div aria-live="polite" className="flex flex-col gap-2">
            {issues.length === 0 ? (
              <OkBox>Nenhum problema encontrado.</OkBox>
            ) : (
              issues.map((issue) =>
                issue.level === 'erro' ? (
                  <ErrorBox key={issue.message}>{issue.message}</ErrorBox>
                ) : (
                  <WarningBox key={issue.message}>{issue.message}</WarningBox>
                ),
              )
            )}
          </div>
          <p className="text-xs text-muted">
            Publique o arquivo na raiz do domínio
            (https://seusite.com.br/robots.txt). Ele orienta os robôs, mas não
            protege páginas: conteúdo privado precisa de senha.
          </p>
        </div>
      </Panel>
    </div>
  );
}
