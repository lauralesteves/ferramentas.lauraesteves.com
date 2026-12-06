import { useId, useMemo, useState } from 'react';
import { CopyButton, Panel, Segmented } from '../../../components/ui';
import { Check, OkBox } from '../_shared/b-ui';
import {
  analyze,
  buildOutputs,
  type CspState,
  DIRECTIVES,
  type DirectiveInfo,
  type DirectiveState,
  KEYWORDS,
  PRESETS,
} from './lib';

const EMPTY: DirectiveState = { keywords: [], custom: '' };

function DirectiveRow({
  info,
  state,
  onChange,
}: {
  info: DirectiveInfo;
  state: DirectiveState;
  onChange: (s: DirectiveState) => void;
}) {
  const id = useId();
  const isReport = info.name.startsWith('report-');
  const active = state.keywords.length > 0 || state.custom.trim() !== '';
  return (
    <fieldset
      className={`rounded-xl border p-3 ${active ? 'border-cyan/50 bg-bg' : 'border-line bg-bg/50'}`}
    >
      <legend className="px-1 font-mono text-sm font-semibold text-text">
        {info.name}
      </legend>
      <p className="mb-2 text-xs text-muted">
        {info.description}
        {info.noMeta ? ' Só funciona como cabeçalho HTTP.' : ''}
      </p>
      {!isReport && (
        <div className="mb-2 flex flex-wrap gap-x-3 gap-y-1.5">
          {KEYWORDS.map((k) => (
            <label
              key={k}
              className="flex cursor-pointer items-center gap-1.5 font-mono text-xs text-text"
            >
              <input
                type="checkbox"
                checked={state.keywords.includes(k)}
                onChange={(e) =>
                  onChange({
                    ...state,
                    keywords: e.target.checked
                      ? [...state.keywords, k].sort(
                          (a, b) =>
                            KEYWORDS.indexOf(a as never) -
                            KEYWORDS.indexOf(b as never),
                        )
                      : state.keywords.filter((x) => x !== k),
                  })
                }
              />
              {k}
            </label>
          ))}
        </div>
      )}
      <label htmlFor={`${id}-custom`} className="sr-only">
        {isReport ? `Valor de ${info.name}` : `Outras fontes para ${info.name}`}
      </label>
      <input
        id={`${id}-custom`}
        className="input !min-h-9 font-mono text-sm"
        spellCheck={false}
        placeholder={
          isReport
            ? info.name === 'report-uri'
              ? 'https://exemplo.com.br/csp-report'
              : 'csp-endpoint'
            : 'https://cdn.exemplo.com.br nonce-abc123'
        }
        value={state.custom}
        onChange={(e) => onChange({ ...state, custom: e.target.value })}
      />
    </fieldset>
  );
}

type Output = 'header' | 'meta' | 'nginx' | 'apache';

const LEVEL_STYLE = {
  alto: 'border-danger/50 bg-danger/10 text-danger',
  médio: 'border-amber/50 bg-amber/10 text-amber',
  info: 'border-line bg-surface-2 text-muted',
};

export default function GeradorDeCsp() {
  const [state, setState] = useState<CspState>(() => PRESETS[1].state());
  const [reportOnly, setReportOnly] = useState(false);
  const [output, setOutput] = useState<Output>('header');

  const outputs = useMemo(
    () => buildOutputs(state, reportOnly),
    [state, reportOnly],
  );
  const warnings = useMemo(() => analyze(state), [state]);
  const selected = output === 'meta' && reportOnly ? '' : outputs[output];

  const update = (name: string, s: DirectiveState) =>
    setState((prev) => ({
      ...prev,
      directives: { ...prev.directives, [name]: s },
    }));

  const render = (list: DirectiveInfo[]) =>
    list.map((info) => (
      <DirectiveRow
        key={info.name}
        info={info}
        state={state.directives[info.name] ?? EMPTY}
        onChange={(s) => update(info.name, s)}
      />
    ));

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="flex flex-col gap-4">
        <Panel title="Ponto de partida">
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className="btn btn-ghost !min-h-9 text-sm"
                onClick={() => setState(p.state())}
              >
                {p.label}
              </button>
            ))}
            <button
              type="button"
              className="btn btn-ghost !min-h-9 text-sm"
              onClick={() =>
                setState({ directives: {}, upgradeInsecure: false })
              }
            >
              Limpar
            </button>
          </div>
        </Panel>
        <Panel title="Diretivas">
          <div className="flex flex-col gap-3">
            {render(DIRECTIVES.filter((d) => d.common))}
            <details className="rounded-xl border border-line p-3">
              <summary className="cursor-pointer text-sm font-medium text-text">
                Mais diretivas
              </summary>
              <div className="mt-3 flex flex-col gap-3">
                {render(DIRECTIVES.filter((d) => !d.common))}
              </div>
            </details>
            <Check
              label="upgrade-insecure-requests"
              hint="Troca automaticamente http:// por https:// nos recursos da página."
              checked={state.upgradeInsecure}
              onChange={(v) => setState((s) => ({ ...s, upgradeInsecure: v }))}
            />
          </div>
        </Panel>
      </div>

      <div className="flex flex-col gap-4">
        <Panel title="Política" actions={<CopyButton value={selected} />}>
          <div className="flex flex-col gap-3">
            <Segmented<Output>
              label="Formato"
              value={output}
              onChange={setOutput}
              options={[
                { value: 'header', label: 'Cabeçalho' },
                { value: 'meta', label: 'Meta tag' },
                { value: 'nginx', label: 'Nginx' },
                { value: 'apache', label: 'Apache' },
              ]}
            />
            <Check
              label="Só relatar (Report-Only)"
              hint="Testa a política sem bloquear nada. Bom para começar."
              checked={reportOnly}
              onChange={setReportOnly}
            />
            <label htmlFor="csp-out" className="sr-only">
              Política gerada
            </label>
            <textarea
              id="csp-out"
              className="input min-h-40 break-all font-mono text-sm"
              readOnly
              spellCheck={false}
              value={selected}
              aria-live="polite"
            />
            {output === 'meta' && reportOnly && (
              <p className="text-sm text-amber">
                O modo Report-Only não funciona em meta tag, só como cabeçalho.
              </p>
            )}
            {output === 'meta' && !reportOnly && (
              <p className="text-xs text-muted">
                Na meta tag, frame-ancestors, report-uri e report-to são
                ignorados e foram removidos.
              </p>
            )}
          </div>
        </Panel>
        <Panel title="Análise">
          <ul className="flex flex-col gap-2" aria-live="polite">
            {warnings.length === 0 && (
              <li>
                <OkBox>Nenhum problema encontrado.</OkBox>
              </li>
            )}
            {warnings.map((w) => (
              <li
                key={w.message}
                className={`rounded-xl border px-3 py-2 text-sm ${LEVEL_STYLE[w.level]}`}
              >
                <span className="font-semibold uppercase">{w.level}</span>:{' '}
                {w.message}
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
