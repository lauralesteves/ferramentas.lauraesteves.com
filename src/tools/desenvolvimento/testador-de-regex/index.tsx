import { useDeferredValue, useId, useMemo, useState } from 'react';
import { CopyButton, Field, Panel } from '../../../components/ui';
import { formatNumber } from '../../../lib/format';
import { Notice } from '../_shared/a-ui';
import { MAX_MATCHES, replaceAll, runRegex, segments } from './lib';

const FLAGS: { flag: string; label: string; hint: string }[] = [
  { flag: 'g', label: 'g', hint: 'global: todos os casamentos' },
  { flag: 'i', label: 'i', hint: 'ignora maiúsculas/minúsculas' },
  { flag: 'm', label: 'm', hint: 'multilinha: ^ e $ por linha' },
  { flag: 's', label: 's', hint: 'ponto casa quebra de linha' },
  { flag: 'u', label: 'u', hint: 'unicode' },
  { flag: 'y', label: 'y', hint: 'sticky: a partir de lastIndex' },
];

const CHEATSHEET: [string, string][] = [
  ['\\d', 'dígito'],
  ['\\w', 'letra, dígito ou _'],
  ['\\s', 'espaço em branco'],
  ['.', 'qualquer caractere'],
  ['[abc]', 'um entre a, b ou c'],
  ['[^abc]', 'nenhum de a, b, c'],
  ['^ $', 'início e fim'],
  ['a* a+ a?', '0+, 1+, 0 ou 1'],
  ['a{2,4}', 'de 2 a 4 vezes'],
  ['(…)', 'grupo de captura'],
  ['(?<nome>…)', 'grupo nomeado'],
  ['(?:…)', 'grupo sem captura'],
  ['a|b', 'a ou b'],
  ['(?=…) (?!…)', 'lookahead'],
  ['\\b', 'borda de palavra'],
];

const COLORS = ['bg-cyan/25', 'bg-purple/30'];

export default function TestadorDeRegex() {
  const id = useId();
  const [pattern, setPattern] = useState(
    '(?<usuario>[\\w.+-]+)@(?<dominio>[\\w-]+\\.[\\w.]+)',
  );
  const [flags, setFlags] = useState('g');
  const [text, setText] = useState(
    'Fale com laura@exemplo.com.br ou suporte@empresa.com.\nEmail inválido: fulano@semponto',
  );
  const [replacement, setReplacement] = useState(
    '$<usuario> [arroba] $<dominio>',
  );

  const deferredText = useDeferredValue(text);
  const result = useMemo(
    () => runRegex(pattern, flags, deferredText),
    [pattern, flags, deferredText],
  );
  const replaced = useMemo(
    () =>
      result.ok ? replaceAll(pattern, flags, deferredText, replacement) : null,
    [result.ok, pattern, flags, deferredText, replacement],
  );

  const toggle = (flag: string) =>
    setFlags((f) =>
      f.includes(flag)
        ? f.replace(flag, '')
        : FLAGS.map((x) => x.flag)
            .filter((x) => x === flag || f.includes(x))
            .join(''),
    );

  return (
    <div className="flex flex-col gap-4">
      <Panel title="Expressão">
        <div className="flex flex-col gap-3">
          <Field label="Padrão (sem as barras)" htmlFor={`${id}-re`}>
            <div className="flex items-center gap-2 font-mono">
              <span aria-hidden="true" className="text-muted">
                /
              </span>
              <input
                id={`${id}-re`}
                className="input font-mono"
                value={pattern}
                spellCheck={false}
                autoComplete="off"
                onChange={(e) => setPattern(e.target.value)}
                aria-invalid={!result.ok}
              />
              <span aria-hidden="true" className="text-muted">
                /{flags}
              </span>
            </div>
          </Field>
          <fieldset className="m-0 flex flex-wrap gap-2 border-0 p-0">
            <legend className="mb-2 text-sm font-medium">Flags</legend>
            {FLAGS.map(({ flag, label, hint }) => (
              <label
                key={flag}
                title={hint}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-sm ${flags.includes(flag) ? 'border-cyan text-cyan' : 'border-line text-muted'}`}
              >
                <input
                  type="checkbox"
                  checked={flags.includes(flag)}
                  onChange={() => toggle(flag)}
                />
                <span className="font-mono font-bold">{label}</span>
                <span className="hidden sm:inline">{hint}</span>
              </label>
            ))}
          </fieldset>
          <div aria-live="polite">
            {result.ok ? (
              <p className="text-sm text-muted">
                {result.matches.length === 0
                  ? 'Nenhum casamento.'
                  : `${formatNumber(result.matches.length, 0)} casamento${result.matches.length === 1 ? '' : 's'}${result.truncated ? ` (mostrando só os primeiros ${MAX_MATCHES})` : ''}.`}
              </p>
            ) : (
              <Notice tone="error" title="Expressão inválida">
                {result.error}
              </Notice>
            )}
          </div>
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Texto de teste">
          <Field label="Texto" htmlFor={`${id}-txt`}>
            <textarea
              id={`${id}-txt`}
              className="input min-h-56 font-mono text-sm"
              spellCheck={false}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </Field>
          <p className="mt-3 mb-1 text-sm font-medium">Destaque</p>
          <div className="max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-xl border border-line bg-bg p-3 font-mono text-sm">
            {result.ok
              ? segments(deferredText, result.matches).map((s, i) =>
                  s.match < 0 ? (
                    // biome-ignore lint/suspicious/noArrayIndexKey: segmentos são posicionais
                    <span key={i}>{s.text}</span>
                  ) : (
                    <mark
                      // biome-ignore lint/suspicious/noArrayIndexKey: segmentos são posicionais
                      key={i}
                      className={`rounded text-text ${COLORS[s.match % 2]}`}
                    >
                      {s.text}
                    </mark>
                  ),
                )
              : deferredText}
          </div>
        </Panel>

        <Panel title="Casamentos">
          {result.ok && result.matches.length > 0 ? (
            <ol className="m-0 flex max-h-[28rem] list-none flex-col gap-2 overflow-auto p-0">
              {result.matches.slice(0, 200).map((m, i) => (
                <li
                  key={m.index}
                  className="rounded-xl border border-line bg-bg p-3 text-sm"
                >
                  <p className="flex flex-wrap items-baseline gap-2">
                    <span className="text-muted">#{i + 1}</span>
                    <code className="break-all font-mono text-cyan">
                      {m.text === '' ? '(vazio)' : m.text}
                    </code>
                    <span className="text-xs text-muted">
                      posição {m.index}–{m.end}
                    </span>
                  </p>
                  {m.groups.length > 0 && (
                    <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 font-mono text-xs">
                      {[
                        ...m.groups.map((g, gi) => [`$${gi + 1}`, g] as const),
                        ...Object.entries(m.named).map(
                          ([name, g]) => [`<${name}>`, g] as const,
                        ),
                      ].map(([label, g]) => (
                        <div key={label} className="contents">
                          <dt className="text-muted">{label}</dt>
                          <dd className="m-0 break-all">
                            {g === undefined ? (
                              <span className="text-muted">não casou</span>
                            ) : (
                              g
                            )}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted">Os casamentos aparecem aqui.</p>
          )}
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          title="Substituição"
          actions={<CopyButton value={replaced ?? ''} />}
        >
          <Field
            label="Substituir por"
            htmlFor={`${id}-rep`}
            hint="Use $1, $2… para grupos, $<nome> para grupos nomeados e $& para o casamento inteiro."
          >
            <input
              id={`${id}-rep`}
              className="input font-mono"
              value={replacement}
              spellCheck={false}
              onChange={(e) => setReplacement(e.target.value)}
            />
          </Field>
          <label
            htmlFor={`${id}-out`}
            className="mt-3 mb-1 block text-sm font-medium"
          >
            Resultado
          </label>
          <textarea
            id={`${id}-out`}
            className="input min-h-32 font-mono text-sm"
            readOnly
            value={replaced ?? ''}
          />
        </Panel>
        <Panel title="Referência rápida">
          <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
            {CHEATSHEET.map(([token, desc]) => (
              <div key={token} className="contents">
                <dt className="font-mono text-cyan">{token}</dt>
                <dd className="m-0 text-muted">{desc}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>
    </div>
  );
}
