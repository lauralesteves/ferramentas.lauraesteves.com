import { useId, useState } from 'react';
import {
  CopyButton,
  Field,
  Panel,
  Stat,
  StatGrid,
} from '../../../components/ui';
import { formatBytes, formatNumber, parseNumber } from '../../../lib/format';
import {
  charStats,
  LIMITS,
  type LimitStatus,
  limitStatus,
  smsInfo,
} from './lib';

const STATUS_STYLE: Record<
  LimitStatus,
  { bar: string; text: string; label: string }
> = {
  vazio: { bar: 'bg-line', text: 'text-muted', label: '' },
  curto: { bar: 'bg-amber', text: 'text-amber', label: 'curto' },
  ok: { bar: 'bg-green', text: 'text-green', label: 'ok' },
  perto: { bar: 'bg-amber', text: 'text-amber', label: 'quase no limite' },
  excedido: { bar: 'bg-danger', text: 'text-danger', label: 'passou' },
};

function LimitRow({
  name,
  length,
  max,
  min,
  note,
}: {
  name: string;
  length: number;
  max: number;
  min?: number;
  note?: string;
}) {
  const status = limitStatus(length, { max, min });
  const style = STATUS_STYLE[status];
  const left = max - length;
  return (
    <li className="text-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2">
        <span className="font-medium">{name}</span>
        <span className={style.text}>
          {formatNumber(length)} / {formatNumber(max)}
          {status !== 'vazio' && (
            <>
              {' · '}
              {left >= 0
                ? `sobram ${formatNumber(left)}`
                : `${formatNumber(-left)} a mais`}
            </>
          )}
        </span>
      </div>
      <div
        className="mt-1 h-1.5 overflow-hidden rounded-full bg-bg"
        aria-hidden="true"
      >
        <div
          className={`h-1.5 rounded-full transition-[width] ${style.bar}`}
          style={{ width: `${Math.min(100, (length / max) * 100)}%` }}
        />
      </div>
      {note && <p className="mt-0.5 text-xs text-muted">{note}</p>}
    </li>
  );
}

export default function ContadorDeCaracteres() {
  const id = useId();
  const [text, setText] = useState('');
  const [custom, setCustom] = useState('');
  const stats = charStats(text);
  const sms = smsInfo(text);
  const customMax = parseNumber(custom);

  return (
    <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
      <div className="flex flex-col gap-4">
        <Panel
          title="Seu texto"
          actions={
            <>
              <CopyButton value={text} />
              <button
                type="button"
                className="btn btn-ghost !min-h-9 !px-3 text-sm"
                disabled={text === ''}
                onClick={() => setText('')}
              >
                Limpar
              </button>
            </>
          }
        >
          <Field label="Cole ou digite o texto" htmlFor={`${id}-texto`}>
            <textarea
              id={`${id}-texto`}
              className="input min-h-60"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </Field>
        </Panel>

        <Panel title="Números do texto">
          <div aria-live="polite">
            <StatGrid>
              <Stat
                label="Caracteres"
                value={formatNumber(stats.characters)}
                highlight
              />
              <Stat label="Sem espaços" value={formatNumber(stats.noSpaces)} />
              <Stat label="Palavras" value={formatNumber(stats.words)} />
              <Stat label="Linhas" value={formatNumber(stats.lines)} />
              <Stat label="Letras" value={formatNumber(stats.letters)} />
              <Stat label="Dígitos" value={formatNumber(stats.digits)} />
              <Stat label="Espaços" value={formatNumber(stats.spaces)} />
              <Stat label="Pontuação" value={formatNumber(stats.punctuation)} />
              <Stat label="Emoji" value={formatNumber(stats.emoji)} />
              <Stat
                label="Tamanho"
                value={formatBytes(stats.bytes)}
                hint="em UTF-8"
              />
            </StatGrid>
          </div>
        </Panel>
      </div>

      <div className="flex flex-col gap-4">
        <Panel title="Limites">
          <ul className="grid gap-3">
            {LIMITS.map((limit) => (
              <LimitRow
                key={limit.id}
                name={limit.name}
                length={stats.characters}
                max={limit.max}
                min={limit.min}
                note={limit.note}
              />
            ))}
            {Number.isFinite(customMax) && customMax > 0 && (
              <LimitRow
                name="Meu limite"
                length={stats.characters}
                max={Math.round(customMax)}
              />
            )}
          </ul>
          <Field
            label="Limite personalizado"
            htmlFor={`${id}-limite`}
            className="mt-4"
          >
            <input
              id={`${id}-limite`}
              className="input"
              inputMode="numeric"
              placeholder="Ex.: 500"
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
            />
          </Field>
        </Panel>

        <Panel title="SMS">
          <div aria-live="polite" className="grid gap-2 text-sm">
            <p>
              <span className="font-title text-2xl font-bold gradient-text">
                {sms.parts}
              </span>{' '}
              {sms.parts === 1 ? 'mensagem' : 'mensagens'} ·{' '}
              {formatNumber(sms.units)} unidades em {sms.encoding}
            </p>
            <p className="text-muted">
              {sms.encoding === 'GSM-7'
                ? 'Até 160 caracteres em uma mensagem, 153 por parte quando divide.'
                : 'Com acentos como ã, õ, ç, á ou emoji, o SMS vira UCS-2: 70 caracteres em uma mensagem, 67 por parte.'}
            </p>
            {sms.offending.length > 0 && (
              <p className="text-muted">
                Caracteres que forçam UCS-2:{' '}
                <span className="font-mono text-amber">
                  {sms.offending.slice(0, 20).join(' ')}
                </span>
              </p>
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
}
