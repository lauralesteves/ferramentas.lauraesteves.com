import { useCallback, useId, useState } from 'react';
import { CopyButton, Field, Panel, Segmented } from '../../../components/ui';
import { NameGenerator } from '../_shared/NameGenerator';
import {
  CLAN_LANGUAGES,
  CLAN_STYLES,
  type ClanLanguage,
  type ClanStyle,
  clanNames,
  makeTag,
} from './lib';

const TAG_LENGTHS = ['2', '3', '4', '5'];

export default function NomesDeCla() {
  const id = useId();
  const [style, setStyle] = useState<ClanStyle>('epico');
  const [language, setLanguage] = useState<ClanLanguage>('pt');
  const [tagLength, setTagLength] = useState('3');
  const [showTag, setShowTag] = useState(true);
  const [ownName, setOwnName] = useState('');

  const generate = useCallback(
    (count: number) =>
      clanNames(
        { style, language, tagLength: Number(tagLength), showTag },
        count,
      ),
    [style, language, tagLength, showTag],
  );

  const ownTag = makeTag(ownName, Number(tagLength));

  return (
    <div className="grid gap-4">
      <NameGenerator
        storageKey="cla"
        generate={generate}
        controls={
          <>
            <Field label="Estilo" htmlFor={`${id}-style`}>
              <select
                id={`${id}-style`}
                className="input"
                value={style}
                onChange={(e) => setStyle(e.target.value as ClanStyle)}
              >
                {CLAN_STYLES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </Field>
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-text">Idioma</span>
              <Segmented
                label="Idioma"
                value={language}
                options={CLAN_LANGUAGES}
                onChange={setLanguage}
              />
            </div>
            <div className="grid grid-cols-2 items-end gap-3">
              <Field label="Letras da tag" htmlFor={`${id}-tag`}>
                <select
                  id={`${id}-tag`}
                  className="input"
                  value={tagLength}
                  onChange={(e) => setTagLength(e.target.value)}
                >
                  {TAG_LENGTHS.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </Field>
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={showTag}
                  onChange={(e) => setShowTag(e.target.checked)}
                />
                Mostrar tag [ABC]
              </label>
            </div>
          </>
        }
      />

      <Panel title="Já tem um nome? Gere só a tag">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <Field label="Nome do clã" htmlFor={`${id}-own`}>
            <input
              id={`${id}-own`}
              className="input"
              value={ownName}
              maxLength={60}
              placeholder="Guardiões da Aurora"
              onChange={(e) => setOwnName(e.target.value)}
            />
          </Field>
          <div className="flex items-center gap-2">
            <output
              htmlFor={`${id}-own`}
              aria-live="polite"
              className="min-w-20 rounded-xl border border-line bg-bg px-3 py-2 text-center font-mono text-lg font-bold text-cyan"
            >
              {ownTag ? `[${ownTag}]` : '[...]'}
            </output>
            <CopyButton value={ownTag ? `[${ownTag}]` : ''} />
          </div>
        </div>
      </Panel>
    </div>
  );
}
