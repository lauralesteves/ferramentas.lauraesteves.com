import { useDeferredValue, useId, useState } from 'react';
import { Field, Panel, Stat, StatGrid } from '../../../components/ui';
import { formatNumber } from '../../../lib/format';
import { analyze, BANDS, LONG_SENTENCE } from './lib';

const COLOR_TEXT = {
  green: 'text-green',
  cyan: 'text-cyan',
  amber: 'text-amber',
  danger: 'text-danger',
} as const;

const sentenceClass = (n: number) =>
  n > LONG_SENTENCE + 10
    ? 'bg-danger/20 text-text'
    : n > LONG_SENTENCE
      ? 'bg-amber/20 text-text'
      : '';

export default function LegibilidadeDoTexto() {
  const id = useId();
  const [text, setText] = useState('');
  const deferred = useDeferredValue(text);
  const result = analyze(deferred);
  const shownScore = result ? Math.max(0, Math.min(100, result.score)) : 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Seu texto">
          <Field
            label="Cole ou digite o texto"
            htmlFor={`${id}-texto`}
            hint="Quanto mais longo o texto (algumas frases ou mais), mais confiável o índice."
          >
            <textarea
              id={`${id}-texto`}
              className="input min-h-72"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </Field>
        </Panel>

        <Panel title="Índice Flesch (português)">
          <div aria-live="polite">
            {!result ? (
              <p className="text-muted">
                Digite um texto para medir a legibilidade.
              </p>
            ) : (
              <>
                <div className="flex flex-wrap items-end justify-between gap-2">
                  <p className="font-title text-5xl font-bold gradient-text">
                    {formatNumber(result.score, 1)}
                  </p>
                  <p
                    className={`font-title text-xl font-bold ${COLOR_TEXT[result.band.color]}`}
                  >
                    {result.band.label}
                  </p>
                </div>
                <p className="mt-1 text-sm text-muted">
                  {result.band.audience}
                </p>
                <div className="relative mt-4" aria-hidden="true">
                  <div className="flex h-2.5 overflow-hidden rounded-full">
                    <div className="w-1/4 bg-danger" />
                    <div className="w-1/4 bg-amber" />
                    <div className="w-1/4 bg-cyan" />
                    <div className="w-1/4 bg-green" />
                  </div>
                  <div
                    className="absolute -top-1 h-4.5 w-1 -translate-x-1/2 rounded bg-text"
                    style={{ left: `${shownScore}%` }}
                  />
                  <div className="mt-1 flex justify-between text-xs text-muted">
                    <span>0</span>
                    <span>25</span>
                    <span>50</span>
                    <span>75</span>
                    <span>100</span>
                  </div>
                </div>
                <div className="mt-4">
                  <StatGrid>
                    <Stat label="Palavras" value={formatNumber(result.words)} />
                    <Stat
                      label="Frases"
                      value={formatNumber(result.sentences)}
                    />
                    <Stat
                      label="Sílabas"
                      value={formatNumber(result.syllables)}
                    />
                    <Stat
                      label="Palavras por frase"
                      value={formatNumber(result.wordsPerSentence, 1)}
                    />
                    <Stat
                      label="Sílabas por palavra"
                      value={formatNumber(result.syllablesPerWord, 2)}
                    />
                    <Stat
                      label="Polissílabas"
                      value={`${formatNumber(result.polysyllabicShare * 100, 0)}%`}
                      hint="4 sílabas ou mais"
                    />
                  </StatGrid>
                </div>
              </>
            )}
          </div>
        </Panel>
      </div>

      {result && (
        <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
          <Panel title="Frases no texto">
            <p className="mb-3 flex flex-wrap gap-3 text-xs text-muted">
              <span>
                <span className="mr-1 inline-block h-3 w-3 rounded-sm bg-amber/40 align-middle" />
                mais de {LONG_SENTENCE} palavras
              </span>
              <span>
                <span className="mr-1 inline-block h-3 w-3 rounded-sm bg-danger/40 align-middle" />
                mais de {LONG_SENTENCE + 10} palavras
              </span>
            </p>
            <div className="flex flex-col gap-3 leading-relaxed text-muted">
              {result.paragraphs.map((para, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: parágrafos não têm id
                <p key={i}>
                  {para.map((s, j) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: frases podem se repetir
                    <span key={j}>
                      <span
                        className={`rounded px-0.5 ${sentenceClass(s.words)}`}
                      >
                        {s.text}
                      </span>{' '}
                    </span>
                  ))}
                </p>
              ))}
            </div>
          </Panel>

          <Panel title="Dicas">
            <ul className="list-disc space-y-2 pl-5 text-sm">
              {result.longSentences.length > 0 ? (
                <li>
                  {result.longSentences.length === 1
                    ? 'Uma frase passa'
                    : `${result.longSentences.length} frases passam`}{' '}
                  de {LONG_SENTENCE} palavras. Quebrar em frases menores costuma
                  ajudar mais que trocar palavras.
                </li>
              ) : (
                <li>Nenhuma frase longa demais. Ótimo.</li>
              )}
              {result.longWords.length > 0 && (
                <li>
                  Palavras longas que talvez tenham sinônimo mais curto:{' '}
                  <span className="text-muted">
                    {result.longWords.slice(0, 15).join(', ')}
                    {result.longWords.length > 15 ? '…' : ''}
                  </span>
                </li>
              )}
            </ul>
            <table className="mt-5 w-full text-left text-sm">
              <caption className="mb-2 text-left font-medium">
                Como ler o índice
              </caption>
              <tbody>
                {BANDS.map((band, i) => (
                  <tr
                    key={band.label}
                    className="border-t border-line align-top"
                  >
                    <td className="py-1.5 pr-2 whitespace-nowrap text-muted">
                      {i === 0
                        ? '75–100'
                        : i === BANDS.length - 1
                          ? '0–25'
                          : `${band.min}–${BANDS[i - 1].min}`}
                    </td>
                    <td
                      className={`py-1.5 pr-2 font-medium ${COLOR_TEXT[band.color]}`}
                    >
                      {band.label}
                    </td>
                    <td className="py-1.5 text-muted">{band.audience}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-xs text-muted">
              Fórmula de Martins et al. (1996): 248,835 − 1,015 × (palavras por
              frase) − 84,6 × (sílabas por palavra). As sílabas são contadas
              automaticamente e podem variar um pouco da divisão da gramática.
            </p>
          </Panel>
        </div>
      )}
    </div>
  );
}
