import { useState } from 'react';
import { Panel, Segmented, Stat, StatGrid } from '../../../components/ui';
import { formatNumber } from '../../../lib/format';
import { EstimateNote, NumField } from '../_shared/b-NumField';
import { localId, num } from '../_shared/b-num';
import { layoutFabric } from './lib';

interface EditPiece {
  id: string;
  name: string;
  width: string;
  length: string;
  qty: string;
}

const piece = (
  name: string,
  width: string,
  length: string,
  qty: string,
): EditPiece => ({ id: localId('p'), name, width, length, qty });

const COLORS = [
  '#00f0f9',
  '#a955ff',
  '#22c55e',
  '#f59e0b',
  '#ff6b8b',
  '#60a5fa',
];

type WidthOption = '140' | '150' | '280' | 'outra';

export default function CalculadoraDeTecido() {
  const [pieces, setPieces] = useState<EditPiece[]>(() => [
    piece('Frente da saia', '55', '70', '1'),
    piece('Costas da saia', '55', '70', '1'),
    piece('Cós', '8', '75', '1'),
    piece('Bolso', '18', '20', '2'),
  ]);
  const [widthOpt, setWidthOpt] = useState<WidthOption>('140');
  const [customWidth, setCustomWidth] = useState('110');
  const [seam, setSeam] = useState('1,5');
  const [grain, setGrain] = useState<'fio' | 'livre'>('fio');
  const [waste, setWaste] = useState('10');

  const fabricWidth =
    widthOpt === 'outra' ? num(customWidth) : Number(widthOpt);

  const update = (id: string, patch: Partial<EditPiece>) =>
    setPieces(pieces.map((p) => (p.id === id ? { ...p, ...patch } : p)));

  const r = layoutFabric({
    pieces: pieces.map((p) => ({
      name: p.name,
      width: num(p.width),
      length: num(p.length),
      qty: num(p.qty),
    })),
    fabricWidth,
    seam: num(seam),
    allowRotate: grain === 'livre',
    waste: num(waste),
  });

  // desenho: escala para caber em ~320 px de largura
  const scale = fabricWidth > 0 ? 320 / fabricWidth : 1;
  const drawH = r ? Math.max(r.layoutLength * scale, 1) : 0;

  return (
    <div className="flex flex-col gap-4">
      <Panel title="Peças (medidas do molde, em cm)">
        <div className="flex flex-col gap-2">
          <div className="hidden grid-cols-[1fr_6rem_6rem_5rem_2.75rem] gap-2 text-xs text-muted sm:grid">
            <span>Peça</span>
            <span>Largura</span>
            <span>Comprimento</span>
            <span>Qtd.</span>
            <span />
          </div>
          {pieces.map((p, i) => (
            <div
              key={p.id}
              className="grid grid-cols-3 gap-2 border-b border-line pb-2 sm:grid-cols-[1fr_6rem_6rem_5rem_2.75rem] sm:border-0 sm:pb-0"
            >
              <div className="col-span-3 flex items-center gap-2 sm:col-span-1">
                <span
                  aria-hidden="true"
                  className="size-3 shrink-0 rounded-full"
                  style={{ background: COLORS[i % COLORS.length] }}
                />
                <input
                  className="input"
                  aria-label={`Nome da peça ${i + 1}`}
                  value={p.name}
                  onChange={(e) => update(p.id, { name: e.target.value })}
                />
              </div>
              <input
                className="input"
                inputMode="decimal"
                aria-label={`Largura de ${p.name || `peça ${i + 1}`} em cm`}
                value={p.width}
                onChange={(e) => update(p.id, { width: e.target.value })}
              />
              <input
                className="input"
                inputMode="decimal"
                aria-label={`Comprimento de ${p.name || `peça ${i + 1}`} em cm`}
                value={p.length}
                onChange={(e) => update(p.id, { length: e.target.value })}
              />
              <input
                className="input"
                inputMode="numeric"
                aria-label={`Quantidade de ${p.name || `peça ${i + 1}`}`}
                value={p.qty}
                onChange={(e) => update(p.id, { qty: e.target.value })}
              />
              <button
                type="button"
                className="btn btn-ghost !px-0"
                aria-label={`Remover ${p.name || `peça ${i + 1}`}`}
                onClick={() => setPieces(pieces.filter((x) => x.id !== p.id))}
              >
                ×
              </button>
            </div>
          ))}
          <button
            type="button"
            className="btn btn-ghost self-start"
            onClick={() => setPieces([...pieces, piece('', '', '', '1')])}
          >
            + Peça
          </button>
          <p className="text-xs text-muted">
            Comprimento é a medida no sentido do fio (paralela à ourela). Não
            some a margem: ela é aplicada abaixo. Para peças cortadas na dobra,
            informe a largura aberta.
          </p>
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Tecido">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">Largura do tecido</span>
              <Segmented<WidthOption>
                label="Largura do tecido"
                value={widthOpt}
                onChange={setWidthOpt}
                options={[
                  { value: '140', label: '1,40 m' },
                  { value: '150', label: '1,50 m' },
                  { value: '280', label: '2,80 m' },
                  { value: 'outra', label: 'Outra' },
                ]}
              />
            </div>
            {widthOpt === 'outra' && (
              <NumField
                label="Largura útil"
                unit="cm"
                value={customWidth}
                onChange={setCustomWidth}
                className="max-w-xs"
              />
            )}
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">
                Sentido do fio / estampa
              </span>
              <Segmented<'fio' | 'livre'>
                label="Sentido do fio ou estampa"
                value={grain}
                onChange={setGrain}
                options={[
                  { value: 'fio', label: 'Respeitar o fio' },
                  { value: 'livre', label: 'Pode girar as peças' },
                ]}
              />
              <p className="text-xs text-muted">
                Estampa direcional, veludo e tecidos com pelo pedem respeitar o
                fio.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <NumField
                label="Margem de costura"
                unit="cm"
                value={seam}
                onChange={setSeam}
                hint="Somada em cada lado da peça."
              />
              <NumField
                label="Perda"
                unit="%"
                value={waste}
                onChange={setWaste}
                hint="Encolhimento, acerto de corte, casar estampa."
              />
            </div>
          </div>
        </Panel>

        <Panel title="Quanto comprar">
          <div aria-live="polite">
            {r && r.placed.length > 0 ? (
              <StatGrid>
                <Stat
                  label="Comprar"
                  value={`${formatNumber(r.meters, 2)} m`}
                  highlight
                  hint={`de tecido com ${formatNumber(fabricWidth / 100, 2)} m de largura`}
                />
                <Stat
                  label="Encaixe"
                  value={`${formatNumber(r.layoutLength / 100, 2)} m`}
                  hint="sem a perda"
                />
                <Stat
                  label="Aproveitamento"
                  value={`${formatNumber(r.usage, 0)}%`}
                />
                <Stat
                  label="Fileiras"
                  value={formatNumber(r.shelves.length, 0)}
                />
              </StatGrid>
            ) : (
              <p className="text-sm text-muted">
                Informe peças com largura, comprimento e quantidade.
              </p>
            )}
            {r && r.tooWide.length > 0 && (
              <p className="mt-3 text-sm text-danger">
                Mais largas que o tecido (precisam de emenda ou de tecido mais
                largo):{' '}
                {r.tooWide
                  .map((i) => pieces[i]?.name || `peça ${i + 1}`)
                  .join(', ')}
                .
              </p>
            )}
          </div>
          <EstimateNote>
            O encaixe por fileiras é simples e costuma sobrar um pouco de
            tecido. Um encaixe feito à mão sobre o molde real pode economizar.
            Lave o tecido antes de cortar se ele encolhe.
          </EstimateNote>
        </Panel>
      </div>

      {r && r.placed.length > 0 && (
        <Panel title="Encaixe sugerido">
          <div className="overflow-x-auto">
            <svg
              role="img"
              aria-label={`Desenho do encaixe: ${r.placed.length} peças em ${formatNumber(r.layoutLength / 100, 2)} m de tecido`}
              width={320 + 2}
              height={drawH + 2}
              viewBox={`-1 -1 ${320 + 2} ${drawH + 2}`}
              className="mx-auto block"
            >
              <rect
                x={0}
                y={0}
                width={320}
                height={drawH}
                fill="#0f0f1a"
                stroke="#2a2a44"
              />
              {r.placed.map((pl, k) => (
                <rect
                  // biome-ignore lint/suspicious/noArrayIndexKey: posições fixas do encaixe
                  key={k}
                  x={pl.x * scale}
                  y={pl.y * scale}
                  width={pl.w * scale}
                  height={pl.h * scale}
                  fill={COLORS[pl.piece % COLORS.length]}
                  fillOpacity={0.35}
                  stroke={COLORS[pl.piece % COLORS.length]}
                >
                  <title>
                    {pieces[pl.piece]?.name || `Peça ${pl.piece + 1}`}
                    {pl.rotated ? ' (girada)' : ''}
                  </title>
                </rect>
              ))}
            </svg>
          </div>
          <p className="mt-2 text-center text-xs text-muted">
            Largura do tecido na horizontal, comprimento na vertical. Margem de
            costura incluída.
          </p>
        </Panel>
      )}
    </div>
  );
}
