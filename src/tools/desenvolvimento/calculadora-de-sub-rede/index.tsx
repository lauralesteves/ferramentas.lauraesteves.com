import { useId, useMemo, useState } from 'react';
import {
  CopyButton,
  Field,
  Panel,
  Stat,
  StatGrid,
} from '../../../components/ui';
import { formatNumber } from '../../../lib/format';
import { formatIpv4, maskFromPrefix } from '../_shared/b-ip';
import { ErrorBox } from '../_shared/b-ui';
import {
  divide,
  parseSubnetInput,
  splitBits,
  subnetInfo,
  validSplit,
} from './lib';

const PREFIXES = Array.from({ length: 33 }, (_, i) => 32 - i);

export default function CalculadoraDeSubRede() {
  const id = useId();
  const [ip, setIp] = useState('192.168.10.37');
  const [prefix, setPrefix] = useState('24');
  const [splitPrefix, setSplitPrefix] = useState('26');

  const parsed = useMemo(() => parseSubnetInput(ip, prefix), [ip, prefix]);
  const info =
    'error' in parsed ? null : subnetInfo(parsed.address, parsed.prefix);
  const inlinePrefix = /[/\s]/.test(ip.trim());

  const effectiveSplit = info
    ? validSplit(info.prefix, Number(splitPrefix))
    : null;
  const split = useMemo(() => {
    if ('error' in parsed || effectiveSplit === null) return null;
    return divide(parsed.address, parsed.prefix, effectiveSplit);
  }, [parsed, effectiveSplit]);

  const rows: [string, string][] = info
    ? [
        ['Endereço', info.address],
        ['Notação CIDR', info.cidr],
        ['Endereço de rede', info.network],
        ['Broadcast', info.broadcast],
        ['Máscara', `${info.mask} (/${info.prefix})`],
        ['Wildcard (máscara invertida)', info.wildcard],
        ['Primeiro host', info.firstHost],
        ['Último host', info.lastHost],
        ['Total de endereços', formatNumber(info.total)],
        ['Hosts utilizáveis', formatNumber(info.usable)],
        ['Classe', info.ipClass],
        ['Tipo', info.scope],
        ['Hexadecimal', info.hex],
        ['Inteiro', String(info.integer)],
        ['DNS reverso', info.reverse],
      ]
    : [];

  return (
    <div className="flex flex-col gap-4">
      <Panel title="Endereço e máscara">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Endereço IPv4"
            htmlFor={`${id}-ip`}
            hint="Também aceita 10.0.0.1/8 ou 10.0.0.1 255.0.0.0."
          >
            <input
              id={`${id}-ip`}
              className="input font-mono"
              value={ip}
              inputMode="decimal"
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => setIp(e.target.value)}
            />
          </Field>
          <Field
            label="Máscara de sub-rede"
            htmlFor={`${id}-mask`}
            hint={
              inlinePrefix
                ? 'Usando a máscara digitada junto com o IP.'
                : undefined
            }
          >
            <select
              id={`${id}-mask`}
              className="input font-mono"
              value={prefix}
              disabled={inlinePrefix}
              onChange={(e) => setPrefix(e.target.value)}
            >
              {PREFIXES.map((p) => (
                <option key={p} value={String(p)}>
                  /{p} ({formatIpv4(maskFromPrefix(p, 32))})
                </option>
              ))}
            </select>
          </Field>
        </div>
      </Panel>

      <div aria-live="polite">
        {'error' in parsed ? (
          <ErrorBox>{parsed.error}</ErrorBox>
        ) : (
          info && (
            <StatGrid>
              <Stat label="Rede" value={info.cidr} highlight />
              <Stat label="Broadcast" value={info.broadcast} />
              <Stat
                label="Hosts utilizáveis"
                value={formatNumber(info.usable)}
              />
              <Stat
                label="Tipo"
                value={info.isPrivate ? 'Privado' : 'Público'}
                hint={info.scope}
              />
            </StatGrid>
          )
        )}
      </div>

      {info && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel
            title="Detalhes"
            actions={
              <CopyButton
                value={rows.map(([k, v]) => `${k}: ${v}`).join('\n')}
                label="Copiar tudo"
              />
            }
          >
            <dl className="divide-y divide-line text-sm">
              {rows.map(([k, v]) => (
                <div
                  key={k}
                  className="flex flex-wrap justify-between gap-2 py-2"
                >
                  <dt className="text-muted">{k}</dt>
                  <dd className="font-mono text-text">{v}</dd>
                </div>
              ))}
            </dl>
          </Panel>

          <div className="flex flex-col gap-4">
            <Panel title="Em binário">
              <dl className="flex flex-col gap-3 text-sm">
                {(
                  [
                    ['Endereço', info.binary.address],
                    ['Máscara', info.binary.mask],
                    ['Rede', info.binary.network],
                    ['Broadcast', info.binary.broadcast],
                  ] as const
                ).map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-xs text-muted">{k}</dt>
                    <dd className="overflow-x-auto font-mono text-text">
                      <span className="text-cyan">
                        {splitBits(v, info.prefix).net}
                      </span>
                      <span className="text-purple">
                        {splitBits(v, info.prefix).host}
                      </span>
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="mt-3 text-xs text-muted">
                <span className="text-cyan">Ciano</span>: bits da rede.{' '}
                <span className="text-purple">Roxo</span>: bits dos hosts.
              </p>
            </Panel>

            <Panel title="Dividir em sub-redes">
              {effectiveSplit === null ? (
                <p className="text-sm text-muted">
                  Uma /32 é um único endereço e não pode ser dividida.
                </p>
              ) : (
                <Field label="Novo tamanho de sub-rede" htmlFor={`${id}-split`}>
                  <select
                    id={`${id}-split`}
                    className="input font-mono"
                    value={String(effectiveSplit)}
                    onChange={(e) => setSplitPrefix(e.target.value)}
                  >
                    {PREFIXES.filter(
                      (p) => p > info.prefix && p - info.prefix <= 16,
                    )
                      .reverse()
                      .map((p) => (
                        <option key={p} value={String(p)}>
                          /{p}: {formatNumber(2 ** (p - info.prefix))} sub-redes
                          de {formatNumber(2 ** (32 - p))} endereços
                        </option>
                      ))}
                  </select>
                </Field>
              )}
              {split && split.rows.length > 0 && (
                <div className="mt-3 max-h-80 overflow-auto rounded-xl border border-line">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-surface-2 text-muted">
                      <tr>
                        <th scope="col" className="px-2 py-1.5">
                          Sub-rede
                        </th>
                        <th scope="col" className="px-2 py-1.5">
                          Hosts
                        </th>
                        <th scope="col" className="px-2 py-1.5">
                          Broadcast
                        </th>
                      </tr>
                    </thead>
                    <tbody className="font-mono">
                      {split.rows.map((r) => (
                        <tr key={r.cidr} className="border-t border-line">
                          <td className="px-2 py-1.5 text-cyan">{r.cidr}</td>
                          <td className="px-2 py-1.5">
                            {r.first} – {r.last}
                          </td>
                          <td className="px-2 py-1.5">{r.broadcast}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {split && split.count > split.rows.length && (
                <p className="mt-2 text-xs text-muted">
                  Mostrando as primeiras {formatNumber(split.rows.length)} de{' '}
                  {formatNumber(split.count)} sub-redes.
                </p>
              )}
            </Panel>
          </div>
        </div>
      )}
    </div>
  );
}
