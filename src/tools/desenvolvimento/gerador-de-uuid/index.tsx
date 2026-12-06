import { useCallback, useEffect, useId, useState } from 'react';
import {
  CopyButton,
  Field,
  Panel,
  Segmented,
  Stat,
  StatGrid,
} from '../../../components/ui';
import { downloadText } from '../../../lib/download';
import { Check, Notice } from '../_shared/a-ui';
import {
  inspectUuid,
  styleUuid,
  type UuidStyle,
  uuidV4,
  uuidV7Batch,
} from './lib';

type Version = 'v4' | 'v7';

const dateFmt = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'full',
  timeStyle: 'medium',
});

export default function GeradorDeUuid() {
  const id = useId();
  const [version, setVersion] = useState<Version>('v4');
  const [count, setCount] = useState(10);
  const [style, setStyle] = useState<UuidStyle>({
    upper: false,
    hyphens: true,
    braces: false,
  });
  const [raw, setRaw] = useState<string[]>([]);
  const [probe, setProbe] = useState('');

  const generate = useCallback(() => {
    setRaw(
      version === 'v4'
        ? Array.from({ length: count }, () => uuidV4())
        : uuidV7Batch(count),
    );
  }, [version, count]);

  useEffect(generate, [generate]);

  const list = raw.map((u) => styleUuid(u, style));
  const text = list.join('\n');
  const info = probe.trim() ? inspectUuid(probe) : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 lg:grid-cols-[2fr_3fr]">
        <Panel title="Opções">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">Versão</span>
              <Segmented
                label="Versão do UUID"
                value={version}
                options={[
                  { value: 'v4', label: 'v4 (aleatório)' },
                  { value: 'v7', label: 'v7 (ordenado por tempo)' },
                ]}
                onChange={setVersion}
              />
              <p className="text-xs text-muted">
                {version === 'v4'
                  ? '122 bits aleatórios. O padrão mais usado.'
                  : 'Começa com o horário em milissegundos: ótimo como chave primária de banco, porque mantém a ordem de inserção.'}
              </p>
            </div>
            <Field label="Quantidade (1 a 1000)" htmlFor={`${id}-qtd`}>
              <input
                id={`${id}-qtd`}
                type="number"
                className="input"
                min={1}
                max={1000}
                value={count}
                onChange={(e) =>
                  setCount(
                    Math.min(1000, Math.max(1, Number(e.target.value) || 1)),
                  )
                }
              />
            </Field>
            <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
              <legend className="mb-2 text-sm font-medium">Formato</legend>
              <Check
                label="Letras maiúsculas"
                checked={style.upper}
                onChange={(upper) => setStyle((s) => ({ ...s, upper }))}
              />
              <Check
                label="Com hífens"
                checked={style.hyphens}
                onChange={(hyphens) => setStyle((s) => ({ ...s, hyphens }))}
              />
              <Check
                label="Entre chaves { }"
                checked={style.braces}
                onChange={(braces) => setStyle((s) => ({ ...s, braces }))}
              />
            </fieldset>
          </div>
        </Panel>

        <Panel
          title={`${list.length} UUID${list.length === 1 ? '' : 's'} ${version}`}
          actions={
            <>
              <CopyButton value={text} label="Copiar todos" />
              <button
                type="button"
                className="btn btn-ghost !min-h-9 !px-3 text-sm"
                onClick={() => downloadText(text, `uuids-${version}.txt`)}
              >
                Baixar
              </button>
              <button
                type="button"
                className="btn btn-primary !min-h-9 text-sm"
                onClick={generate}
              >
                Gerar novos
              </button>
            </>
          }
        >
          <label htmlFor={`${id}-out`} className="sr-only">
            UUIDs gerados
          </label>
          <textarea
            id={`${id}-out`}
            className="input min-h-80 font-mono text-sm"
            readOnly
            spellCheck={false}
            value={text}
            aria-live="polite"
          />
        </Panel>
      </div>

      <Panel title="Inspecionar um UUID">
        <Field
          label="Cole um UUID para ver versão, variante e data embutida"
          htmlFor={`${id}-probe`}
        >
          <input
            id={`${id}-probe`}
            className="input font-mono"
            value={probe}
            onChange={(e) => setProbe(e.target.value)}
            placeholder="ex.: 0190f3a2-7b1c-7d3e-8f00-123456789abc"
            spellCheck={false}
          />
        </Field>
        <div aria-live="polite" className="mt-3">
          {probe.trim() &&
            (info ? (
              <StatGrid>
                <Stat
                  label="Versão"
                  value={
                    info.nil ? 'Nil' : info.max ? 'Max' : `v${info.version}`
                  }
                  highlight
                />
                <Stat label="Variante" value={info.variant} />
                <Stat
                  label="Data embutida"
                  value={info.date ? dateFmt.format(info.date) : '—'}
                  hint={
                    info.date
                      ? 'No fuso do seu navegador'
                      : 'Esta versão não guarda data'
                  }
                />
              </StatGrid>
            ) : (
              <Notice tone="error">
                Não é um UUID válido: são 32 dígitos hexadecimais, com ou sem
                hífens.
              </Notice>
            ))}
        </div>
      </Panel>
    </div>
  );
}
