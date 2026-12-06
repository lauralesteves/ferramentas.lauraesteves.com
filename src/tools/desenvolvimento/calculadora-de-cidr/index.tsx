import { useId, useMemo, useState } from 'react';
import {
  CopyButton,
  Field,
  Panel,
  Segmented,
  Stat,
  StatGrid,
} from '../../../components/ui';
import { formatNumber } from '../../../lib/format';
import { ErrorBox, WarningBox } from '../_shared/b-ui';
import { aggregate, cidrToRange, rangeToCidr } from './lib';

type Mode = 'cidr' | 'range' | 'aggregate';

function BlockList({ blocks }: { blocks: string[] }) {
  return (
    <ul className="flex max-h-96 flex-col gap-1 overflow-auto rounded-xl border border-line bg-bg p-2 font-mono text-sm">
      {blocks.map((b) => (
        <li key={b} className="px-1 text-cyan">
          {b}
        </li>
      ))}
    </ul>
  );
}

function CidrMode() {
  const id = useId();
  const [input, setInput] = useState('10.20.30.40/22');
  const r = useMemo(() => cidrToRange(input), [input]);
  return (
    <div className="flex flex-col gap-4">
      <Panel title="Bloco CIDR">
        <Field
          label="Bloco"
          htmlFor={`${id}-cidr`}
          hint="IPv4 ou IPv6, por exemplo 192.168.0.0/16 ou 2001:db8::/32."
        >
          <input
            id={`${id}-cidr`}
            className="input font-mono"
            value={input}
            spellCheck={false}
            autoComplete="off"
            onChange={(e) => setInput(e.target.value)}
          />
        </Field>
      </Panel>
      <div aria-live="polite" className="flex flex-col gap-4">
        {'error' in r ? (
          r.error && <ErrorBox>{r.error}</ErrorBox>
        ) : (
          <>
            {r.notAligned && (
              <WarningBox>
                O endereço digitado não é o início do bloco. A rede correta é{' '}
                <strong className="font-mono">{r.cidr}</strong>.
              </WarningBox>
            )}
            <StatGrid>
              <Stat label="Rede" value={r.cidr} highlight />
              <Stat label="Primeiro endereço" value={r.first} />
              <Stat label="Último endereço" value={r.last} />
              <Stat label="Total de endereços" value={r.total} />
              {r.mask && <Stat label="Máscara" value={r.mask} />}
              {r.wildcard && <Stat label="Wildcard" value={r.wildcard} />}
            </StatGrid>
            {r.expandedFirst && (
              <Panel title="Forma expandida">
                <dl className="flex flex-col gap-2 font-mono text-sm">
                  <div>
                    <dt className="font-sans text-xs text-muted">Início</dt>
                    <dd className="break-all">{r.expandedFirst}</dd>
                  </div>
                  <div>
                    <dt className="font-sans text-xs text-muted">Fim</dt>
                    <dd className="break-all">{r.expandedLast}</dd>
                  </div>
                </dl>
              </Panel>
            )}
            <div>
              <CopyButton
                value={`${r.first} - ${r.last}`}
                label="Copiar faixa"
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function RangeMode() {
  const id = useId();
  const [start, setStart] = useState('192.168.0.10');
  const [end, setEnd] = useState('192.168.0.200');
  const r = useMemo(() => rangeToCidr(start, end), [start, end]);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Faixa de endereços">
        <div className="flex flex-col gap-4">
          <Field label="Endereço inicial" htmlFor={`${id}-start`}>
            <input
              id={`${id}-start`}
              className="input font-mono"
              value={start}
              spellCheck={false}
              autoComplete="off"
              onChange={(e) => {
                const value = e.target.value;
                // Aceita colar "início - fim" no primeiro campo.
                const m = /^\s*(\S+)\s*[-–]\s*(\S+)\s*$/.exec(value);
                if (m) {
                  setStart(m[1]);
                  setEnd(m[2]);
                } else setStart(value);
              }}
            />
          </Field>
          <Field label="Endereço final" htmlFor={`${id}-end`}>
            <input
              id={`${id}-end`}
              className="input font-mono"
              value={end}
              spellCheck={false}
              autoComplete="off"
              onChange={(e) => setEnd(e.target.value)}
            />
          </Field>
          <p className="text-xs text-muted">
            Dica: cole "10.0.0.1 - 10.0.0.99" no primeiro campo para preencher
            os dois.
          </p>
        </div>
      </Panel>
      <Panel
        title="Blocos CIDR"
        actions={
          'error' in r ? undefined : <CopyButton value={r.blocks.join('\n')} />
        }
      >
        <div aria-live="polite" className="flex flex-col gap-3">
          {'error' in r ? (
            r.error && <ErrorBox>{r.error}</ErrorBox>
          ) : (
            <>
              <StatGrid>
                <Stat
                  label="Blocos"
                  value={formatNumber(r.blocks.length)}
                  highlight
                />
                <Stat label="Endereços" value={r.total} />
              </StatGrid>
              <BlockList blocks={r.blocks} />
              {r.truncated && (
                <WarningBox>Mostrando só os primeiros 512 blocos.</WarningBox>
              )}
            </>
          )}
        </div>
      </Panel>
    </div>
  );
}

function AggregateMode() {
  const id = useId();
  const [input, setInput] = useState(
    '10.0.0.0/24\n10.0.1.0/24\n10.0.2.0/23\n10.0.1.128/25\n192.168.10.0/24',
  );
  const r = useMemo(() => aggregate(input), [input]);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Blocos">
        <Field
          label="Um bloco por linha"
          htmlFor={`${id}-list`}
          hint="Blocos repetidos, sobrepostos ou vizinhos são unidos."
        >
          <textarea
            id={`${id}-list`}
            className="input min-h-72 font-mono text-sm"
            spellCheck={false}
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
        </Field>
      </Panel>
      <Panel
        title="Lista mínima"
        actions={<CopyButton value={r.blocks.join('\n')} />}
      >
        <div aria-live="polite" className="flex flex-col gap-3">
          {r.invalid.length > 0 && (
            <WarningBox>
              Ignorados por serem inválidos: {r.invalid.slice(0, 10).join(', ')}
            </WarningBox>
          )}
          <StatGrid>
            <Stat label="Antes" value={formatNumber(r.before)} />
            <Stat
              label="Depois"
              value={formatNumber(r.blocks.length)}
              highlight
            />
          </StatGrid>
          {r.blocks.length > 0 && <BlockList blocks={r.blocks} />}
        </div>
      </Panel>
    </div>
  );
}

export default function CalculadoraDeCidr() {
  const [mode, setMode] = useState<Mode>('cidr');
  return (
    <div className="flex flex-col gap-4">
      <Segmented<Mode>
        label="O que calcular"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'cidr', label: 'CIDR → faixa' },
          { value: 'range', label: 'Faixa → CIDR' },
          { value: 'aggregate', label: 'Agrupar blocos' },
        ]}
      />
      {mode === 'cidr' && <CidrMode />}
      {mode === 'range' && <RangeMode />}
      {mode === 'aggregate' && <AggregateMode />}
    </div>
  );
}
