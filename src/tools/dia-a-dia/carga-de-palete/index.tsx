import { useState } from 'react';
import { Panel, Segmented, Stat, StatGrid } from '../../../components/ui';
import { formatNumber } from '../../../lib/format';
import { EstimateNote, NumField } from '../_shared/b-NumField';
import { num } from '../_shared/b-num';
import { calcPallet, type PalletResult } from './lib';

type PalletType = 'pbr' | 'europeu' | 'outro';

const PALLETS: Record<
  Exclude<PalletType, 'outro'>,
  { l: number; w: number; h: number }
> = {
  pbr: { l: 120, w: 100, h: 15 },
  europeu: { l: 120, w: 80, h: 14.4 },
};

function LayerDrawing({ r, L, W }: { r: PalletResult; L: number; W: number }) {
  const scale = 300 / L;
  const boxes: { x: number; y: number; w: number; d: number; key: string }[] =
    [];
  r.pattern.blocks.forEach((b, bi) => {
    for (let c = 0; c < b.cols; c++)
      for (let k = 0; k < b.rows; k++)
        boxes.push({
          x: b.x + c * b.w,
          y: b.y + k * b.d,
          w: b.w,
          d: b.d,
          key: `${bi}-${c}-${k}`,
        });
  });
  return (
    <svg
      role="img"
      aria-label={`Vista de cima de uma camada: ${r.pattern.count} caixas`}
      width={302}
      height={W * scale + 2}
      viewBox={`-1 -1 302 ${W * scale + 2}`}
      className="mx-auto block"
    >
      <rect
        x={0}
        y={0}
        width={300}
        height={W * scale}
        fill="#3b2f22"
        stroke="#8a8fa3"
      />
      {boxes.map((b) => (
        <rect
          key={b.key}
          x={b.x * scale}
          y={b.y * scale}
          width={b.w * scale}
          height={b.d * scale}
          fill="#00f0f9"
          fillOpacity={0.25}
          stroke="#00f0f9"
        />
      ))}
    </svg>
  );
}

export default function CargaDePalete() {
  const [type, setType] = useState<PalletType>('pbr');
  const [pl, setPl] = useState('120');
  const [pw, setPw] = useState('100');
  const [ph, setPh] = useState('15');
  const [maxH, setMaxH] = useState('170');
  const [maxW, setMaxW] = useState('1000');
  const [bl, setBl] = useState('40');
  const [bw, setBw] = useState('30');
  const [bh, setBh] = useState('25');
  const [bkg, setBkg] = useState('8');

  const chooseType = (t: PalletType) => {
    setType(t);
    if (t === 'outro') return;
    const p = PALLETS[t];
    setPl(String(p.l));
    setPw(String(p.w));
    setPh(String(p.h).replace('.', ','));
  };

  const L = num(pl);
  const W = num(pw);
  const r = calcPallet({
    palletL: L,
    palletW: W,
    palletH: num(ph),
    maxHeight: num(maxH),
    maxWeight: num(maxW),
    boxL: num(bl),
    boxW: num(bw),
    boxH: num(bh),
    boxWeight: num(bkg),
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Palete">
          <div className="flex flex-col gap-4">
            <Segmented<PalletType>
              label="Tipo de palete"
              value={type}
              onChange={chooseType}
              options={[
                { value: 'pbr', label: 'PBR 1,00 × 1,20 m' },
                { value: 'europeu', label: 'Europeu 0,80 × 1,20 m' },
                { value: 'outro', label: 'Outro' },
              ]}
            />
            <div className="grid grid-cols-3 gap-3">
              <NumField
                label="Comprimento"
                unit="cm"
                value={pl}
                onChange={(v) => {
                  setPl(v);
                  setType('outro');
                }}
              />
              <NumField
                label="Largura"
                unit="cm"
                value={pw}
                onChange={(v) => {
                  setPw(v);
                  setType('outro');
                }}
              />
              <NumField
                label="Altura do palete"
                unit="cm"
                value={ph}
                onChange={setPh}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <NumField
                label="Altura máxima total"
                unit="cm"
                value={maxH}
                onChange={setMaxH}
                hint="Palete + carga. Veja o limite do caminhão ou da porta-palete."
              />
              <NumField
                label="Peso máximo da carga"
                unit="kg"
                value={maxW}
                onChange={setMaxW}
                hint="Deixe vazio para não limitar."
              />
            </div>
          </div>
        </Panel>
        <Panel title="Caixa">
          <div className="grid grid-cols-2 gap-3">
            <NumField
              label="Comprimento"
              unit="cm"
              value={bl}
              onChange={setBl}
            />
            <NumField label="Largura" unit="cm" value={bw} onChange={setBw} />
            <NumField label="Altura" unit="cm" value={bh} onChange={setBh} />
            <NumField label="Peso" unit="kg" value={bkg} onChange={setBkg} />
          </div>
          <p className="mt-3 text-xs text-muted">
            A caixa fica sempre com o mesmo lado para cima; só gira na
            horizontal.
          </p>
        </Panel>
      </div>

      <Panel title="Carga">
        <div aria-live="polite">
          {r ? (
            <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
              <div>
                <StatGrid>
                  <Stat
                    label="Total de caixas"
                    value={formatNumber(r.total, 0)}
                    highlight
                    hint={`limitado pel${r.limitedBy === 'peso' ? 'o peso' : 'a altura'}`}
                  />
                  <Stat
                    label="Por camada"
                    value={formatNumber(r.pattern.count, 0)}
                    hint={
                      r.pattern.name === 'Misto'
                        ? 'arranjo misto'
                        : r.pattern.name
                    }
                  />
                  <Stat label="Camadas" value={formatNumber(r.layers, 0)} />
                  <Stat
                    label="Peso da carga"
                    value={`${formatNumber(r.weight, 1)} kg`}
                  />
                  <Stat
                    label="Altura final"
                    value={`${formatNumber(r.loadHeight, 1)} cm`}
                  />
                  <Stat
                    label="Ocupação da base"
                    value={`${formatNumber(r.areaUsage, 1)}%`}
                  />
                  <Stat
                    label="Ocupação do volume"
                    value={`${formatNumber(r.volumeUsage, 1)}%`}
                  />
                </StatGrid>
                <p className="mt-3 text-sm text-muted">
                  Orientação A (comprimento da caixa no comprimento do palete):{' '}
                  {r.orientationA} caixas por camada. Orientação B (girada):{' '}
                  {r.orientationB}.
                  {r.pattern.count > Math.max(r.orientationA, r.orientationB) &&
                    ' Combinando as duas orientações cabe mais, como no desenho.'}
                  {r.limitedBy === 'peso' &&
                    ` O peso limita a carga a ${formatNumber(r.byWeight, 0)} caixas.`}
                </p>
              </div>
              {r.pattern.count > 0 && (
                <figure>
                  <LayerDrawing r={r} L={L} W={W} />
                  <figcaption className="mt-2 text-center text-xs text-muted">
                    Vista de cima de uma camada
                  </figcaption>
                </figure>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted">
              Informe as medidas do palete, a altura máxima e as medidas da
              caixa.
            </p>
          )}
        </div>
        <EstimateNote>
          Não considera caixas para fora da borda, amarração cruzada entre
          camadas nem a resistência ao empilhamento da caixa de baixo. Confira a
          capacidade do palete e do veículo.
        </EstimateNote>
      </Panel>
    </div>
  );
}
