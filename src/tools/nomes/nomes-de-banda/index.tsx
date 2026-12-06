import { useCallback, useId, useState } from 'react';
import { Field, Segmented } from '../../../components/ui';
import { NameGenerator } from '../_shared/NameGenerator';
import { bandNames, GENRES, type Genre, LANGUAGES, type Language } from './lib';

export default function NomesDeBanda() {
  const id = useId();
  const [genre, setGenre] = useState<Genre>('rock');
  const [language, setLanguage] = useState<Language>('pt');

  const generate = useCallback(
    (count: number) => bandNames({ genre, language }, count),
    [genre, language],
  );

  return (
    <NameGenerator
      storageKey="banda"
      generate={generate}
      controls={
        <>
          <Field label="Gênero musical" htmlFor={`${id}-genre`}>
            <select
              id={`${id}-genre`}
              className="input"
              value={genre}
              onChange={(e) => setGenre(e.target.value as Genre)}
            >
              {GENRES.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
          </Field>
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-text">Idioma</span>
            <Segmented
              label="Idioma"
              value={language}
              options={LANGUAGES}
              onChange={setLanguage}
            />
          </div>
        </>
      }
    />
  );
}
