import { useEffect, useId, useState } from 'react';
import {
  CopyButton,
  Field,
  Panel,
  Segmented,
  Stat,
  StatGrid,
} from '../../../components/ui';
import { Notice } from '../_shared/a-ui';
import {
  formatLong,
  formatOffset,
  formatShort,
  isoInZone,
  LOCAL,
  offsetMinutes,
  parseLocalInput,
  parseTimestamp,
  relativeTime,
  toLocalInput,
  UNIT_LABEL,
  type UnitChoice,
  zonedToEpoch,
} from './lib';

const browserZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

const ZONES: { value: string; label: string }[] = [
  { value: LOCAL, label: `Fuso do navegador (${browserZone})` },
  { value: 'America/Sao_Paulo', label: 'Brasília (America/Sao_Paulo)' },
  { value: 'UTC', label: 'UTC' },
  { value: 'America/Manaus', label: 'Manaus (America/Manaus)' },
  { value: 'America/Rio_Branco', label: 'Acre (America/Rio_Branco)' },
  { value: 'America/Noronha', label: 'Fernando de Noronha' },
];

const SHOWN = [LOCAL, 'UTC', 'America/Sao_Paulo'];
const ZONE_TITLE: Record<string, string> = {
  [LOCAL]: `Seu fuso (${browserZone})`,
  UTC: 'UTC',
  'America/Sao_Paulo': 'Brasília (America/Sao_Paulo)',
};

function useNow(interval = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(t);
  }, [interval]);
  return now;
}

export default function ConversorDeTimestamp() {
  const id = useId();
  const now = useNow();
  const [input, setInput] = useState(() =>
    String(Math.floor(Date.now() / 1000)),
  );
  const [unit, setUnit] = useState<UnitChoice>('auto');
  const [zone, setZone] = useState('America/Sao_Paulo');
  const [wall, setWall] = useState(() =>
    toLocalInput(new Date(), 'America/Sao_Paulo'),
  );

  const parsed = parseTimestamp(input, unit);
  const date = parsed ? new Date(parsed.ms) : null;
  const fields = parseLocalInput(wall);
  const epoch = fields ? zonedToEpoch(fields, zone) : null;

  return (
    <div className="flex flex-col gap-4">
      <Panel title="Agora">
        <StatGrid>
          <Stat
            label="Segundos"
            value={<span className="font-mono">{Math.floor(now / 1000)}</span>}
            highlight
          />
          <Stat
            label="Milissegundos"
            value={<span className="font-mono text-xl">{now}</span>}
          />
          <Stat
            label="Brasília"
            value={
              formatShort(new Date(now), 'America/Sao_Paulo').split(', ')[1]
            }
            hint={
              formatShort(new Date(now), 'America/Sao_Paulo').split(', ')[0]
            }
          />
        </StatGrid>
        <div className="mt-3 flex flex-wrap gap-2">
          <CopyButton
            value={String(Math.floor(now / 1000))}
            label="Copiar em segundos"
          />
          <CopyButton value={String(now)} label="Copiar em ms" />
        </div>
      </Panel>

      <Panel title="Timestamp → data">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-end gap-3">
            <Field
              label="Timestamp Unix"
              htmlFor={`${id}-ts`}
              className="min-w-64 flex-1"
            >
              <input
                id={`${id}-ts`}
                className="input font-mono"
                inputMode="numeric"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                aria-invalid={input.trim() !== '' && !parsed}
              />
            </Field>
            <Segmented
              label="Unidade"
              value={unit}
              options={[
                { value: 'auto', label: 'Automático' },
                { value: 's', label: 'Segundos' },
                { value: 'ms', label: 'Milissegundos' },
              ]}
              onChange={setUnit}
            />
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setInput(String(Math.floor(Date.now() / 1000)))}
            >
              Agora
            </button>
          </div>
          <div aria-live="polite" className="flex flex-col gap-3">
            {!date ? (
              input.trim() && (
                <Notice tone="error">
                  Digite só números (ex.: 1733500000 ou 1733500000000).
                </Notice>
              )
            ) : (
              <>
                <p className="text-sm text-muted">
                  Lido como {UNIT_LABEL[parsed?.unit ?? 's']}
                  {unit === 'auto'
                    ? ' (detectado pela quantidade de dígitos)'
                    : ''}{' '}
                  · {relativeTime(date.getTime(), now)}
                </p>
                <div className="grid gap-3 md:grid-cols-3">
                  {SHOWN.map((tz) => (
                    <div
                      key={tz}
                      className="flex flex-col gap-1 rounded-xl border border-line bg-bg p-3"
                    >
                      <p className="text-xs uppercase tracking-wide text-muted">
                        {ZONE_TITLE[tz]} · UTC
                        {formatOffset(offsetMinutes(date, tz))}
                      </p>
                      <p className="font-medium">{formatLong(date, tz)}</p>
                      <p className="font-mono text-sm">
                        {formatShort(date, tz)}
                      </p>
                      <div className="flex items-center gap-2">
                        <code className="min-w-0 flex-1 break-all font-mono text-xs text-cyan">
                          {isoInZone(date, tz)}
                        </code>
                        <CopyButton value={isoInZone(date, tz)} label="ISO" />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </Panel>

      <Panel title="Data → timestamp">
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Data e hora" htmlFor={`${id}-wall`}>
            <input
              id={`${id}-wall`}
              type="datetime-local"
              step={1}
              className="input"
              value={wall}
              onChange={(e) => setWall(e.target.value)}
            />
          </Field>
          <Field label="Nesse fuso" htmlFor={`${id}-zone`}>
            <select
              id={`${id}-zone`}
              className="input"
              value={zone}
              onChange={(e) => setZone(e.target.value)}
            >
              {ZONES.map((z) => (
                <option key={z.value} value={z.value}>
                  {z.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <div aria-live="polite" className="mt-3">
          {epoch === null ? (
            <Notice tone="info">Escolha uma data e hora.</Notice>
          ) : (
            <>
              <StatGrid>
                <Stat
                  label="Segundos"
                  value={
                    <span className="font-mono">
                      {Math.floor(epoch / 1000)}
                    </span>
                  }
                  highlight
                />
                <Stat
                  label="Milissegundos"
                  value={<span className="font-mono text-xl">{epoch}</span>}
                />
                <Stat
                  label="ISO 8601 (UTC)"
                  value={
                    <span className="font-mono text-sm">
                      {new Date(epoch).toISOString()}
                    </span>
                  }
                />
              </StatGrid>
              <div className="mt-3 flex flex-wrap gap-2">
                <CopyButton
                  value={String(Math.floor(epoch / 1000))}
                  label="Copiar segundos"
                />
                <CopyButton value={String(epoch)} label="Copiar ms" />
              </div>
            </>
          )}
        </div>
      </Panel>
    </div>
  );
}
