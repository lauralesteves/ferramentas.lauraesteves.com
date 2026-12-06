import { useCallback, useId, useState } from 'react';
import { Field, Segmented } from '../../../components/ui';
import { NameGenerator } from '../_shared/NameGenerator';
import {
  EXTRAS,
  type Extra,
  GENDERS,
  type Gender,
  RACES,
  type Race,
  rpgNames,
} from './lib';

export default function NomesDeRpg() {
  const id = useId();
  const [race, setRace] = useState<Race>('elfo');
  const [gender, setGender] = useState<Gender>('qualquer');
  const [extra, setExtra] = useState<Extra>('nenhum');

  const generate = useCallback(
    (count: number) => rpgNames({ race, gender, extra }, count),
    [race, gender, extra],
  );

  return (
    <NameGenerator
      storageKey="rpg"
      resultTitle="Personagens"
      generate={generate}
      controls={
        <>
          <Field
            label="Raça"
            htmlFor={`${id}-race`}
            hint="Cada raça tem sílabas próprias: nomes élficos soam fluidos, os de anões e orcs, mais duros."
          >
            <select
              id={`${id}-race`}
              className="input"
              value={race}
              onChange={(e) => setRace(e.target.value as Race)}
            >
              {RACES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </Field>
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-text">Gênero</span>
            <Segmented
              label="Gênero"
              value={gender}
              options={GENDERS}
              onChange={setGender}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-text">Formato</span>
            <Segmented
              label="Formato"
              value={extra}
              options={EXTRAS}
              onChange={setExtra}
            />
          </div>
        </>
      }
    />
  );
}
