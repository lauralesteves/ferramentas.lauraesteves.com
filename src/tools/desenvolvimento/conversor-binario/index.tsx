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
import { Check, Notice } from '../_shared/a-ui';
import {
  BASE_NAMES,
  type Base,
  bitLength,
  codesToText,
  formatInteger,
  parseInteger,
  textToCodes,
} from './lib';

type Mode = 'numero' | 'texto';
const BASES: Base[] = [2, 8, 10, 16];
const BASE_LABEL: Record<Base, string> = {
  2: 'Binário (base 2)',
  8: 'Octal (base 8)',
  10: 'Decimal (base 10)',
  16: 'Hexadecimal (base 16)',
};

function Numeros() {
  const id = useId();
  const [source, setSource] = useState<{ base: Base; raw: string }>({
    base: 10,
    raw: '2024',
  });
  const [group, setGroup] = useState(true);
  const [upper, setUpper] = useState(true);
  const value = parseInteger(source.raw, source.base);
  const invalid = source.raw.trim() !== '' && value === null;

  const shown = (base: Base) => {
    if (base === source.base) return source.raw;
    if (value === null) return '';
    return formatInteger(value, base, { group, upper });
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
      <Panel title="Número">
        <div className="flex flex-col gap-3">
          {BASES.map((base) => (
            <Field
              key={base}
              label={BASE_LABEL[base]}
              htmlFor={`${id}-${base}`}
            >
              <div className="flex gap-2">
                <input
                  id={`${id}-${base}`}
                  className="input font-mono"
                  value={shown(base)}
                  spellCheck={false}
                  autoComplete="off"
                  inputMode={base === 10 ? 'numeric' : 'text'}
                  aria-invalid={base === source.base && invalid}
                  onChange={(e) => setSource({ base, raw: e.target.value })}
                />
                <CopyButton
                  value={
                    value === null ? '' : formatInteger(value, base, { upper })
                  }
                />
              </div>
            </Field>
          ))}
          <div className="flex flex-wrap gap-4">
            <Check
              label="Agrupar dígitos"
              checked={group}
              onChange={setGroup}
            />
            <Check
              label="Hex em maiúsculas"
              checked={upper}
              onChange={setUpper}
            />
          </div>
        </div>
      </Panel>
      <Panel title="Detalhes">
        <div aria-live="polite" className="flex flex-col gap-3">
          {invalid ? (
            <Notice tone="error">
              Esse valor não é um número {BASE_NAMES[source.base]} válido.
            </Notice>
          ) : value === null ? (
            <Notice tone="info">Digite um número em qualquer campo.</Notice>
          ) : (
            <StatGrid>
              <Stat
                label="Bits"
                value={formatNumber(bitLength(value), 0)}
                highlight
              />
              <Stat
                label="Bytes"
                value={formatNumber(Math.ceil(bitLength(value) / 8), 0)}
              />
              {value >= 0n && value <= 0x10ffffn && (
                <Stat
                  label="Caractere"
                  value={
                    value >= 32n && !(value >= 0xd800n && value <= 0xdfffn)
                      ? String.fromCodePoint(Number(value))
                      : '—'
                  }
                  hint={`U+${value.toString(16).toUpperCase().padStart(4, '0')}`}
                />
              )}
            </StatGrid>
          )}
          <p className="text-xs text-muted">
            Aceita números de qualquer tamanho, sinal negativo e prefixos 0b, 0o
            e 0x.
          </p>
        </div>
      </Panel>
    </div>
  );
}

function Texto() {
  const id = useId();
  const [text, setText] = useState('Olá!');
  const [base, setBase] = useState<'2' | '8' | '10' | '16'>('2');
  const [codes, setCodes] = useState('01001111 01101001');
  const b = Number(base) as Base;
  const encoded = textToCodes(text, b);
  const decoded = useMemo(() => {
    try {
      return { text: codesToText(codes, b) };
    } catch (error) {
      return { error: (error as Error).message };
    }
  }, [codes, b]);

  return (
    <div className="flex flex-col gap-4">
      <Segmented
        label="Base dos bytes"
        value={base}
        options={[
          { value: '2', label: 'Binário' },
          { value: '8', label: 'Octal' },
          { value: '10', label: 'Decimal' },
          { value: '16', label: 'Hexadecimal' },
        ]}
        onChange={setBase}
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Texto → bytes" actions={<CopyButton value={encoded} />}>
          <Field label="Texto" htmlFor={`${id}-t`}>
            <textarea
              id={`${id}-t`}
              className="input min-h-32"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </Field>
          <label
            htmlFor={`${id}-e`}
            className="mt-3 mb-1 block text-sm font-medium"
          >
            Bytes UTF-8 em {BASE_NAMES[b]}
          </label>
          <textarea
            id={`${id}-e`}
            className="input min-h-32 font-mono text-sm"
            readOnly
            value={encoded}
            aria-live="polite"
          />
        </Panel>
        <Panel
          title="Bytes → texto"
          actions={<CopyButton value={decoded.text ?? ''} />}
        >
          <Field
            label={`Bytes em ${BASE_NAMES[b]}`}
            htmlFor={`${id}-c`}
            hint="Separe por espaço, vírgula ou quebra de linha. Binário e hex também podem vir colados."
          >
            <textarea
              id={`${id}-c`}
              className="input min-h-32 font-mono text-sm"
              spellCheck={false}
              value={codes}
              onChange={(e) => setCodes(e.target.value)}
            />
          </Field>
          <div aria-live="polite" className="mt-3">
            {decoded.error ? (
              <Notice tone="error">{decoded.error}</Notice>
            ) : (
              <>
                <label
                  htmlFor={`${id}-d`}
                  className="mb-1 block text-sm font-medium"
                >
                  Texto
                </label>
                <textarea
                  id={`${id}-d`}
                  className="input min-h-32"
                  readOnly
                  value={decoded.text}
                />
              </>
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
}

export default function ConversorBinario() {
  const [mode, setMode] = useState<Mode>('numero');
  return (
    <div className="flex flex-col gap-4">
      <Segmented
        label="O que converter"
        value={mode}
        options={[
          { value: 'numero', label: 'Números entre bases' },
          { value: 'texto', label: 'Texto e bytes' },
        ]}
        onChange={setMode}
      />
      {mode === 'numero' ? <Numeros /> : <Texto />}
    </div>
  );
}
