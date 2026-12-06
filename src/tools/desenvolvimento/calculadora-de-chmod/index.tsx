import { useId, useState } from 'react';
import {
  CopyButton,
  Field,
  Panel,
  Stat,
  StatGrid,
} from '../../../components/ui';
import { Check, WarningBox } from '../_shared/b-ui';
import {
  BITS,
  type Bit,
  chmodCommand,
  describe,
  fromOctal,
  fromSymbolic,
  type Perms,
  PRESETS,
  toOctal,
  toSymbolic,
  WHO,
  type Who,
  warnings,
} from './lib';

const INITIAL = fromOctal('755') as Perms;

export default function CalculadoraDeChmod() {
  const id = useId();
  const [perms, setPerms] = useState<Perms>(INITIAL);
  const [octalText, setOctalText] = useState(toOctal(INITIAL));
  const [symText, setSymText] = useState(toSymbolic(INITIAL));
  const [file, setFile] = useState('arquivo');
  const [recursive, setRecursive] = useState(false);

  const apply = (next: Perms, source?: 'octal' | 'sym') => {
    setPerms(next);
    if (source !== 'octal') setOctalText(toOctal(next));
    if (source !== 'sym') setSymText(toSymbolic(next));
  };

  const toggle = (who: Who, bit: Bit, value: boolean) =>
    apply({ ...perms, [who]: { ...perms[who], [bit]: value } });

  const octalValid = fromOctal(octalText) !== null;
  const symValid = fromSymbolic(symText) !== null;
  const command = chmodCommand(perms, file, { recursive });
  const symbolicCommand = chmodCommand(perms, file, {
    recursive,
    symbolic: true,
  });
  const alerts = warnings(perms);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="flex flex-col gap-4">
        <Panel title="Permissões">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <caption className="sr-only">
                Marque as permissões de dono, grupo e outros
              </caption>
              <thead>
                <tr className="text-muted">
                  <th scope="col" className="py-2 text-left font-medium">
                    Quem
                  </th>
                  {BITS.map((b) => (
                    <th key={b.key} scope="col" className="py-2 font-medium">
                      {b.label}
                      <span className="block font-mono text-xs">
                        {b.key} ({b.value})
                      </span>
                    </th>
                  ))}
                  <th scope="col" className="py-2 font-medium">
                    Octal
                  </th>
                </tr>
              </thead>
              <tbody>
                {WHO.map((w) => (
                  <tr key={w.key} className="border-t border-line">
                    <th
                      scope="row"
                      className="py-3 text-left font-medium text-text"
                    >
                      {w.label}
                    </th>
                    {BITS.map((b) => (
                      <td key={b.key} className="py-3 text-center">
                        <input
                          type="checkbox"
                          aria-label={`${w.label}: ${b.label}`}
                          checked={perms[w.key][b.key]}
                          onChange={(e) =>
                            toggle(w.key, b.key, e.target.checked)
                          }
                          className="!h-5 !w-5 cursor-pointer"
                        />
                      </td>
                    ))}
                    <td className="py-3 text-center font-mono text-cyan">
                      {(perms[w.key].r ? 4 : 0) +
                        (perms[w.key].w ? 2 : 0) +
                        (perms[w.key].x ? 1 : 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <fieldset className="mt-4 border-t border-line pt-4">
            <legend className="mb-2 text-sm font-medium text-text">
              Bits especiais
            </legend>
            <div className="grid gap-2 sm:grid-cols-3">
              <Check
                label="Setuid (4)"
                checked={perms.setuid}
                onChange={(v) => apply({ ...perms, setuid: v })}
              />
              <Check
                label="Setgid (2)"
                checked={perms.setgid}
                onChange={(v) => apply({ ...perms, setgid: v })}
              />
              <Check
                label="Sticky (1)"
                checked={perms.sticky}
                onChange={(v) => apply({ ...perms, sticky: v })}
              />
            </div>
          </fieldset>
        </Panel>

        <Panel title="Atalhos comuns">
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((preset) => (
              <button
                key={preset.octal}
                type="button"
                className="btn btn-ghost !min-h-9 text-sm"
                title={preset.label}
                onClick={() => apply(fromOctal(preset.octal) as Perms)}
              >
                <span className="font-mono">{preset.octal}</span>
                <span className="font-normal text-muted">{preset.label}</span>
              </button>
            ))}
          </div>
        </Panel>
      </div>

      <div className="flex flex-col gap-4">
        <Panel title="Valores">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Octal"
              htmlFor={`${id}-oct`}
              hint={
                octalValid
                  ? 'Digite para mudar as caixas.'
                  : 'Use 3 ou 4 dígitos de 0 a 7.'
              }
            >
              <input
                id={`${id}-oct`}
                className="input font-mono text-lg"
                inputMode="numeric"
                value={octalText}
                aria-invalid={!octalValid}
                onChange={(e) => {
                  setOctalText(e.target.value);
                  const next = fromOctal(e.target.value);
                  if (next) apply(next, 'octal');
                }}
              />
            </Field>
            <Field
              label="Simbólico"
              htmlFor={`${id}-sym`}
              hint={symValid ? 'Como no ls -l.' : 'Formato: rwxr-xr-x'}
            >
              <input
                id={`${id}-sym`}
                className="input font-mono text-lg"
                value={symText}
                spellCheck={false}
                aria-invalid={!symValid}
                onChange={(e) => {
                  setSymText(e.target.value);
                  const next = fromSymbolic(e.target.value);
                  if (next) apply(next, 'sym');
                }}
              />
            </Field>
          </div>
          <div className="mt-4" aria-live="polite">
            <StatGrid>
              <Stat label="Octal" value={toOctal(perms, true)} highlight />
              <Stat label="ls -l" value={`-${toSymbolic(perms)}`} />
            </StatGrid>
          </div>
        </Panel>

        <Panel title="Comando">
          <div className="flex flex-col gap-3">
            <Field label="Arquivo ou pasta" htmlFor={`${id}-file`}>
              <input
                id={`${id}-file`}
                className="input font-mono"
                value={file}
                spellCheck={false}
                onChange={(e) => setFile(e.target.value)}
              />
            </Field>
            <Check
              label="Aplicar em subpastas (-R)"
              checked={recursive}
              onChange={setRecursive}
            />
            {[command, symbolicCommand].map((cmd) => (
              <div
                key={cmd}
                className="flex items-center justify-between gap-2 rounded-xl border border-line bg-bg px-3 py-2"
              >
                <code className="break-all font-mono text-sm text-cyan">
                  {cmd}
                </code>
                <CopyButton value={cmd} />
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="O que significa">
          <ul
            className="flex list-disc flex-col gap-1 pl-5 text-sm text-text"
            aria-live="polite"
          >
            {describe(perms).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          {alerts.length > 0 && (
            <div className="mt-3 flex flex-col gap-2">
              {alerts.map((a) => (
                <WarningBox key={a}>{a}</WarningBox>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
