import { useCallback, useId, useState } from 'react';
import { Field, Segmented } from '../../../components/ui';
import { NameGenerator } from '../_shared/NameGenerator';
import { podcastNames, STYLES, type Style, THEMES, type Theme } from './lib';

export default function NomesDePodcast() {
  const id = useId();
  const [theme, setTheme] = useState<Theme>('geral');
  const [style, setStyle] = useState<Style>('misto');
  const [host, setHost] = useState('');

  const generate = useCallback(
    (count: number) => podcastNames({ theme, style, host }, count),
    [theme, style, host],
  );

  return (
    <NameGenerator
      storageKey="podcast"
      generate={generate}
      controls={
        <>
          <Field label="Tema" htmlFor={`${id}-theme`}>
            <select
              id={`${id}-theme`}
              className="input"
              value={theme}
              onChange={(e) => setTheme(e.target.value as Theme)}
            >
              {THEMES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </Field>
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-text">Estilo</span>
            <Segmented
              label="Estilo"
              value={style}
              options={STYLES}
              onChange={setStyle}
            />
          </div>
          <Field
            label="Nome de quem apresenta (opcional)"
            htmlFor={`${id}-host`}
            hint="Entra em algumas sugestões, como “Conversa com Ana”."
          >
            <input
              id={`${id}-host`}
              className="input"
              value={host}
              maxLength={30}
              placeholder="Ana"
              onChange={(e) => setHost(e.target.value)}
            />
          </Field>
        </>
      }
    />
  );
}
