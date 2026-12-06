import { type FormEvent, useEffect, useId, useRef, useState } from 'react';
import { Field, Panel, Stat, StatGrid } from '../../../components/ui';
import { formatNumber } from '../../../lib/format';
import { Notice } from '../_shared/a-ui';
import {
  type DomainInfo,
  diffYmd,
  formatYmd,
  lookupDomain,
  normalizeDomain,
  translateStatus,
} from './lib';

const dateFmt = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' });
const fmt = (d?: Date) => (d ? dateFmt.format(d) : 'não informado');

type State =
  | { kind: 'idle' }
  | { kind: 'loading'; domain: string }
  | { kind: 'error'; message: string }
  | { kind: 'done'; info: DomainInfo };

export default function IdadeDoDominio() {
  const id = useId();
  const [input, setInput] = useState('');
  const [state, setState] = useState<State>({ kind: 'idle' });
  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => controller.current?.abort(), []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    let domain: string;
    try {
      domain = normalizeDomain(input);
    } catch (error) {
      setState({ kind: 'error', message: (error as Error).message });
      return;
    }
    controller.current?.abort();
    const ctrl = new AbortController();
    controller.current = ctrl;
    const timer = setTimeout(() => ctrl.abort(), 20000);
    setState({ kind: 'loading', domain });
    try {
      const info = await lookupDomain(domain, fetch, ctrl.signal);
      if (ctrl !== controller.current) return;
      setState({ kind: 'done', info });
    } catch (error) {
      if (ctrl !== controller.current) return;
      setState({
        kind: 'error',
        message:
          (error as Error).name === 'AbortError'
            ? 'O servidor RDAP demorou demais para responder. Tente de novo.'
            : (error as Error).message,
      });
    } finally {
      clearTimeout(timer);
    }
  };

  const now = new Date();
  const info = state.kind === 'done' ? state.info : null;
  const age = info?.registered ? diffYmd(info.registered, now) : null;
  const left = info?.expires ? diffYmd(now, info.expires) : null;

  return (
    <div className="flex flex-col gap-4">
      <Panel>
        <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
          <Field
            label="Domínio"
            htmlFor={`${id}-d`}
            className="min-w-64 flex-1"
          >
            <input
              id={`${id}-d`}
              className="input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="ex.: exemplo.com.br"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              inputMode="url"
            />
          </Field>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={state.kind === 'loading' || !input.trim()}
          >
            {state.kind === 'loading' ? 'Consultando…' : 'Consultar'}
          </button>
        </form>
        <p className="mt-3 text-xs text-muted">
          Esta é a única ferramenta que usa a internet: o domínio digitado é
          consultado no RDAP público (registro.br para .br, rdap.org para os
          demais). Nada mais é enviado.
        </p>
      </Panel>

      <div aria-live="polite" aria-busy={state.kind === 'loading'}>
        {state.kind === 'loading' && (
          <Notice tone="info">Consultando {state.domain}…</Notice>
        )}
        {state.kind === 'error' && (
          <Notice tone="error" title="Não deu certo">
            {state.message}
          </Notice>
        )}
        {info && (
          <div className="flex flex-col gap-4">
            <Panel title={info.domain}>
              <StatGrid>
                <Stat
                  label="Idade"
                  value={age ? formatYmd(age) : 'desconhecida'}
                  hint={
                    age ? `${formatNumber(age.totalDays, 0)} dias` : undefined
                  }
                  highlight
                />
                <Stat label="Registrado em" value={fmt(info.registered)} />
                <Stat
                  label="Expira em"
                  value={fmt(info.expires)}
                  hint={
                    left
                      ? left.totalDays >= 0
                        ? `faltam ${formatYmd(left)}`
                        : 'já passou da data de expiração'
                      : undefined
                  }
                />
                <Stat label="Última alteração" value={fmt(info.updated)} />
              </StatGrid>
            </Panel>
            <Panel title="Detalhes do registro">
              <dl className="m-0 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[auto_1fr]">
                <dt className="text-muted">Registrar</dt>
                <dd className="m-0">{info.registrar ?? 'não informado'}</dd>
                {info.registrant && (
                  <>
                    <dt className="text-muted">Titular</dt>
                    <dd className="m-0">{info.registrant}</dd>
                  </>
                )}
                <dt className="text-muted">Status</dt>
                <dd className="m-0">
                  {info.status.length ? (
                    <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
                      {info.status.map((s) => (
                        <li
                          key={s}
                          className="rounded-lg border border-line bg-bg px-2 py-0.5 text-xs"
                        >
                          {translateStatus(s)}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    'não informado'
                  )}
                </dd>
                <dt className="text-muted">Servidores DNS</dt>
                <dd className="m-0 font-mono">
                  {info.nameservers.length
                    ? info.nameservers.map((n) => <div key={n}>{n}</div>)
                    : 'não informado'}
                </dd>
                {info.dnssec !== undefined && (
                  <>
                    <dt className="text-muted">DNSSEC</dt>
                    <dd className="m-0">
                      {info.dnssec ? 'assinado' : 'não assinado'}
                    </dd>
                  </>
                )}
              </dl>
            </Panel>
          </div>
        )}
      </div>
    </div>
  );
}
