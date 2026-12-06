import { useId, useState } from 'react';
import {
  CopyButton,
  Field,
  Panel,
  Stat,
  StatGrid,
} from '../../../components/ui';
import { formatNumber } from '../../../lib/format';
import { formatDuration } from '../_shared/text';
import { analyze, topWords } from './lib';

export default function ContadorDePalavras() {
  const id = useId();
  const [text, setText] = useState('');
  const [ignoreStopwords, setIgnoreStopwords] = useState(true);
  const stats = analyze(text);
  const top = topWords(text, { limit: 10, ignoreStopwords });

  return (
    <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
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
        <Field
          label="Cole ou digite o texto"
          htmlFor={`${id}-texto`}
          hint="Tudo é contado aqui no navegador. Nada é enviado."
        >
          <textarea
            id={`${id}-texto`}
            className="input min-h-80"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Era uma vez…"
          />
        </Field>
      </Panel>

      <div className="flex flex-col gap-4">
        <Panel title="Contagem">
          <div aria-live="polite">
            <StatGrid>
              <Stat
                label="Palavras"
                value={formatNumber(stats.words)}
                highlight
              />
              <Stat label="Caracteres" value={formatNumber(stats.characters)} />
              <Stat
                label="Sem espaços"
                value={formatNumber(stats.charactersNoSpaces)}
              />
              <Stat label="Frases" value={formatNumber(stats.sentences)} />
              <Stat label="Parágrafos" value={formatNumber(stats.paragraphs)} />
              <Stat label="Linhas" value={formatNumber(stats.lines)} />
              <Stat
                label="Palavras únicas"
                value={formatNumber(stats.uniqueWords)}
              />
              <Stat
                label="Leitura"
                value={formatDuration(stats.readingMinutes)}
                hint="a 200 palavras/min"
              />
              <Stat
                label="Fala"
                value={formatDuration(stats.speakingMinutes)}
                hint="a 130 palavras/min"
              />
            </StatGrid>
          </div>
          <dl className="mt-4 grid gap-1 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-muted">Média de letras por palavra</dt>
              <dd>{formatNumber(stats.avgWordLength, 1)}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted">Média de palavras por frase</dt>
              <dd>{formatNumber(stats.avgWordsPerSentence, 1)}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted">Palavra mais longa</dt>
              <dd className="break-all text-right">
                {stats.longestWord || '—'}
              </dd>
            </div>
          </dl>
        </Panel>

        <Panel title="Palavras mais usadas">
          <label className="mb-3 flex items-center gap-2 text-sm text-muted">
            <input
              type="checkbox"
              checked={ignoreStopwords}
              onChange={(e) => setIgnoreStopwords(e.target.checked)}
            />
            Ignorar palavras comuns (de, que, o, a…)
          </label>
          {top.length === 0 ? (
            <p className="text-sm text-muted">
              Digite algo para ver a frequência.
            </p>
          ) : (
            <ol className="grid gap-2">
              {top.map((item) => (
                <li key={item.word} className="text-sm">
                  <div className="flex justify-between gap-2">
                    <span className="break-all">{item.word}</span>
                    <span className="text-muted">
                      {item.count}× ({formatNumber(item.share * 100, 1)}%)
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-bg">
                    <div
                      className="h-1.5 rounded-full bg-gradient-to-r from-cyan to-purple"
                      style={{
                        width: `${(item.count / top[0].count) * 100}%`,
                      }}
                    />
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>
    </div>
  );
}
