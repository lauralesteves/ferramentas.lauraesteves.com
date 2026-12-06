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
import { words as countWords } from '../_shared/text';
import { asHtml, asText, generate, type Unit } from './lib';

const MAX: Record<Unit, number> = {
  paragrafos: 50,
  frases: 200,
  palavras: 5000,
};

export default function GeradorDeLoremIpsum() {
  const id = useId();
  const [unit, setUnit] = useState<Unit>('paragrafos');
  const [count, setCount] = useState(3);
  const [startWithLorem, setStartWithLorem] = useState(true);
  const [html, setHtml] = useState(false);
  const [seed, setSeed] = useState(0);

  const safeCount = Math.min(MAX[unit], Math.max(1, count || 1));
  // biome-ignore lint/correctness/useExhaustiveDependencies: seed força um novo texto
  const paragraphs = useMemo(
    () => generate({ unit, count: safeCount, startWithLorem }),
    [unit, safeCount, startWithLorem, seed],
  );
  const output = html ? asHtml(paragraphs) : asText(paragraphs);
  const text = asText(paragraphs);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_2fr]">
      <Panel title="Opções">
        <div className="flex flex-col gap-4">
          <Segmented
            label="Gerar"
            value={unit}
            onChange={(u) => {
              setUnit(u);
              setCount(u === 'paragrafos' ? 3 : u === 'frases' ? 5 : 50);
            }}
            options={[
              { value: 'paragrafos', label: 'Parágrafos' },
              { value: 'frases', label: 'Frases' },
              { value: 'palavras', label: 'Palavras' },
            ]}
          />
          <Field
            label="Quantidade"
            htmlFor={`${id}-qtd`}
            hint={`De 1 a ${formatNumber(MAX[unit])}.`}
          >
            <input
              id={`${id}-qtd`}
              className="input"
              type="number"
              min={1}
              max={MAX[unit]}
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
            />
          </Field>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={startWithLorem}
              onChange={(e) => setStartWithLorem(e.target.checked)}
            />
            Começar com “Lorem ipsum dolor sit amet”
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={html}
              onChange={(e) => setHtml(e.target.checked)}
            />
            Copiar como HTML (&lt;p&gt;)
          </label>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setSeed((s) => s + 1)}
          >
            Gerar outro
          </button>
        </div>
      </Panel>

      <Panel title="Texto gerado" actions={<CopyButton value={output} />}>
        <div aria-live="polite">
          <StatGrid>
            <Stat label="Parágrafos" value={formatNumber(paragraphs.length)} />
            <Stat
              label="Palavras"
              value={formatNumber(countWords(text).length)}
            />
            <Stat label="Caracteres" value={formatNumber(text.length)} />
          </StatGrid>
        </div>
        <div className="mt-4 max-h-[32rem] overflow-auto rounded-xl border border-line bg-bg p-4">
          {html ? (
            <pre className="font-mono text-sm whitespace-pre-wrap break-words">
              {output}
            </pre>
          ) : (
            <div className="flex flex-col gap-3 leading-relaxed">
              {paragraphs.map((p, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: parágrafos gerados
                <p key={i}>{p}</p>
              ))}
            </div>
          )}
        </div>
      </Panel>
    </div>
  );
}
