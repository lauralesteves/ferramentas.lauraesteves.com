import { useEffect, useId, useMemo, useState } from 'react';
import { CopyButton, Field, Panel } from '../../../components/ui';
import { Notice } from '../_shared/a-ui';
import {
  ALG_INFO,
  CLAIMS,
  decodeJwt,
  humanDuration,
  jwtStatus,
  TIME_CLAIMS,
} from './lib';

const EXAMPLE =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkxhdXJhIEVzdGV2ZXMiLCJlbWFpbCI6ImxhdXJhQGV4ZW1wbG8uY29tLmJyIiwiaWF0IjoxNzMzNDQwMDAwLCJleHAiOjE3MzM0NDM2MDB9.dGVzdGUtYXNzaW5hdHVyYS1uYW8tdmVyaWZpY2FkYQ';

const dateFmt = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'full',
  timeStyle: 'medium',
});

const pretty = (v: unknown) => JSON.stringify(v, null, 2);

function ClaimValue({ name, value }: { name: string; value: unknown }) {
  if (TIME_CLAIMS.includes(name) && typeof value === 'number') {
    return (
      <>
        {dateFmt.format(new Date(value * 1000))}
        <span className="block font-mono text-xs text-muted">{value}</span>
      </>
    );
  }
  return (
    <span className="break-all font-mono">
      {typeof value === 'string' ? value : JSON.stringify(value)}
    </span>
  );
}

export default function DecodificadorDeJwt() {
  const id = useId();
  const [input, setInput] = useState(EXAMPLE);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const result = useMemo(() => decodeJwt(input), [input]);
  const status = result.ok ? jwtStatus(result.payload, now) : null;
  const alg = result.ok ? String(result.header.alg ?? '') : '';
  const payload =
    result.ok && result.payload && typeof result.payload === 'object'
      ? (result.payload as Record<string, unknown>)
      : null;

  return (
    <div className="flex flex-col gap-4">
      <Panel title="Token">
        <Field
          label="Cole o JWT"
          htmlFor={`${id}-in`}
          hint='Pode colar com o prefixo "Bearer". O token é lido só no seu navegador.'
        >
          <textarea
            id={`${id}-in`}
            className="input min-h-28 break-all font-mono text-sm"
            spellCheck={false}
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
        </Field>
        <p className="mt-3 text-xs text-amber">
          Esta ferramenta só decodifica: ela não verifica a assinatura. Não
          confie no conteúdo de um token sem validá-lo no servidor com a chave
          certa.
        </p>
      </Panel>

      <div aria-live="polite">
        {!input.trim() ? null : !result.ok ? (
          <Notice tone="error" title="Não consegui ler o token">
            {result.error}
          </Notice>
        ) : (
          <div className="flex flex-col gap-4">
            {status?.kind === 'expired' ? (
              <Notice tone="error" title="Token expirado">
                Expirou há {humanDuration(now - status.at)} (
                {dateFmt.format(new Date(status.at))}).
              </Notice>
            ) : status?.kind === 'not-yet' ? (
              <Notice tone="warn" title="Ainda não é válido">
                Passa a valer em {humanDuration(status.at - now)} (
                {dateFmt.format(new Date(status.at))}).
              </Notice>
            ) : status?.until ? (
              <Notice tone="ok" title="Dentro da validade">
                Expira em {humanDuration(status.until - now)} (
                {dateFmt.format(new Date(status.until))}).
              </Notice>
            ) : (
              <Notice tone="warn" title="Sem data de expiração">
                O token não tem a claim "exp": vale até ser revogado.
              </Notice>
            )}

            <div className="grid gap-4 lg:grid-cols-2">
              <Panel
                title="Cabeçalho"
                actions={<CopyButton value={pretty(result.header)} />}
              >
                <pre className="overflow-x-auto rounded-xl border border-line bg-bg p-3 font-mono text-sm text-purple">
                  {pretty(result.header)}
                </pre>
                {alg && (
                  <p className="mt-2 text-sm text-muted">
                    Algoritmo <strong className="text-text">{alg}</strong>
                    {ALG_INFO[alg] ? `: ${ALG_INFO[alg]}.` : '.'}
                  </p>
                )}
                {alg.toLowerCase() === 'none' && (
                  <div className="mt-2">
                    <Notice tone="error">
                      Token sem assinatura: nunca aceite isso em produção.
                    </Notice>
                  </div>
                )}
              </Panel>
              <Panel
                title="Payload"
                actions={<CopyButton value={pretty(result.payload)} />}
              >
                <pre className="max-h-96 overflow-auto rounded-xl border border-line bg-bg p-3 font-mono text-sm text-cyan">
                  {pretty(result.payload)}
                </pre>
              </Panel>
            </div>

            {payload && Object.keys(payload).length > 0 && (
              <Panel title="Claims">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-sm">
                    <thead>
                      <tr className="text-left text-muted">
                        <th className="border-b border-line py-2 pr-4 font-medium">
                          Claim
                        </th>
                        <th className="border-b border-line py-2 pr-4 font-medium">
                          Significado
                        </th>
                        <th className="border-b border-line py-2 font-medium">
                          Valor
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(payload).map(([k, v]) => (
                        <tr key={k} className="align-top">
                          <td className="border-b border-line py-2 pr-4 font-mono text-cyan">
                            {k}
                          </td>
                          <td className="border-b border-line py-2 pr-4 text-muted">
                            {CLAIMS[k] ?? '—'}
                          </td>
                          <td className="border-b border-line py-2">
                            <ClaimValue name={k} value={v} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Panel>
            )}

            <Panel title="Assinatura">
              <code className="block break-all font-mono text-sm text-muted">
                {result.signature || '(vazia)'}
              </code>
              <p className="mt-2 text-xs text-muted">
                Não verificada. Para conferir, o servidor precisa da chave
                secreta (HS*) ou da chave pública (RS*, ES*, PS*, EdDSA).
              </p>
            </Panel>
          </div>
        )}
      </div>
    </div>
  );
}
