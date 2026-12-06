import { useId, useState } from 'react';
import {
  Field,
  Panel,
  Segmented,
  Stat,
  StatGrid,
} from '../../../components/ui';
import { formatNumber, parseNumber } from '../../../lib/format';
import { compute, type TankInput, validate, type WaterType } from './lib';

const optional = (value: string) =>
  value.trim() === '' ? 0 : parseNumber(value);

export default function VolumeDeAquario() {
  const id = useId();
  const [length, setLength] = useState('80');
  const [width, setWidth] = useState('35');
  const [height, setHeight] = useState('45');
  const [glass, setGlass] = useState('8');
  const [gap, setGap] = useState('3');
  const [substrate, setSubstrate] = useState('5');
  const [water, setWater] = useState<WaterType>('doce');

  const input: TankInput = {
    length: parseNumber(length),
    width: parseNumber(width),
    height: parseNumber(height),
    glassMm: optional(glass),
    gapCm: optional(gap),
    substrateCm: optional(substrate),
    water,
  };
  const error = validate(input);
  const r = error ? null : compute(input);
  const kg = (n: number) => `${formatNumber(n, 1)} kg`;

  const fields: [string, string, string, (v: string) => void, string?][] = [
    ['len', 'Comprimento (cm)', length, setLength],
    ['wid', 'Largura / profundidade (cm)', width, setWidth],
    ['hei', 'Altura (cm)', height, setHeight],
  ];

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Medidas externas">
        <div className="flex flex-col gap-4">
          <div className="grid gap-3 sm:grid-cols-3">
            {fields.map(([key, label, value, set]) => (
              <Field key={key} label={label} htmlFor={`${id}-${key}`}>
                <input
                  id={`${id}-${key}`}
                  className="input"
                  inputMode="decimal"
                  value={value}
                  onChange={(e) => set(e.target.value)}
                />
              </Field>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field
              label="Vidro (mm)"
              htmlFor={`${id}-glass`}
              hint="Opcional. Comum: 4 a 12 mm."
            >
              <input
                id={`${id}-glass`}
                className="input"
                inputMode="decimal"
                value={glass}
                onChange={(e) => setGlass(e.target.value)}
              />
            </Field>
            <Field
              label="Folga até a borda (cm)"
              htmlFor={`${id}-gap`}
              hint="Água abaixo do topo."
            >
              <input
                id={`${id}-gap`}
                className="input"
                inputMode="decimal"
                value={gap}
                onChange={(e) => setGap(e.target.value)}
              />
            </Field>
            <Field
              label="Substrato (cm)"
              htmlFor={`${id}-sub`}
              hint="Altura da camada."
            >
              <input
                id={`${id}-sub`}
                className="input"
                inputMode="decimal"
                value={substrate}
                onChange={(e) => setSubstrate(e.target.value)}
              />
            </Field>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm text-muted">Água</span>
            <Segmented
              label="Tipo de água"
              value={water}
              onChange={setWater}
              options={[
                { value: 'doce', label: 'Doce' },
                { value: 'salgada', label: 'Salgada' },
              ]}
            />
          </div>
        </div>
      </Panel>

      <Panel title="Resultado">
        <div aria-live="polite">
          {!r ? (
            <p className="text-sm text-muted">{error}</p>
          ) : (
            <div className="flex flex-col gap-4">
              <StatGrid>
                <Stat
                  label="Água de fato"
                  value={`${formatNumber(r.waterLiters, 1)} L`}
                  highlight
                  hint="sem vidro, folga e substrato"
                />
                <Stat
                  label="Volume bruto"
                  value={`${formatNumber(r.grossLiters, 1)} L`}
                  hint="medidas externas"
                />
                <Stat
                  label="Volume interno"
                  value={`${formatNumber(r.innerLiters, 1)} L`}
                  hint="descontando o vidro"
                />
              </StatGrid>
              <h3 className="text-sm font-bold">Peso aproximado cheio</h3>
              <StatGrid>
                <Stat label="Água" value={kg(r.waterKg)} />
                <Stat
                  label="Substrato"
                  value={kg(r.substrateKg)}
                  hint={`${formatNumber(r.substrateLiters, 1)} L`}
                />
                <Stat label="Vidro" value={kg(r.glassKg)} />
                <Stat label="Total" value={kg(r.totalKg)} highlight />
              </StatGrid>
            </div>
          )}
        </div>
        <p className="mt-4 text-xs text-muted">
          Estimativas: água doce 1 kg/L, salgada 1,025 kg/L; substrato (areia ou
          cascalho) cerca de 1,6 kg/L; vidro 2,5 g/cm³ (fundo + 4 laterais, sem
          tampa). Não inclui rochas, decoração, equipamentos nem a água retida
          no substrato. Use um móvel feito para aquário e dimensionado com folga
          para o peso total.
        </p>
      </Panel>
    </div>
  );
}
