import { useState } from 'react';
import { Panel, Segmented, Stat, StatGrid } from '../../../components/ui';
import { formatNumber } from '../../../lib/format';
import { EstimateNote, NumField } from '../_shared/b-NumField';
import { num } from '../_shared/b-num';
import { cubedWeight, type Factor, MODALS, type Modal } from './lib';

const kg = (v: number) => `${formatNumber(v, 2)} kg`;

export default function PesoCubado() {
  const [length, setLength] = useState('60');
  const [width, setWidth] = useState('40');
  const [height, setHeight] = useState('30');
  const [weight, setWeight] = useState('5');
  const [qty, setQty] = useState('1');
  const [modal, setModal] = useState<Modal>('expresso');
  const [density, setDensity] = useState('300');
  const [divisor, setDivisor] = useState('6000');

  let factor: Factor;
  if (modal === 'rodoviario')
    factor = { kind: 'densidade', value: num(density) };
  else if (modal === 'personalizado')
    factor = { kind: 'divisor', value: num(divisor) };
  else factor = MODALS[modal].factor;

  const r = cubedWeight({
    length: num(length),
    width: num(width),
    height: num(height),
    realWeight: num(weight),
    qty: num(qty, 1),
    factor,
  });

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Encomenda">
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-3 gap-3">
            <NumField
              label="Comprimento"
              unit="cm"
              value={length}
              onChange={setLength}
            />
            <NumField
              label="Largura"
              unit="cm"
              value={width}
              onChange={setWidth}
            />
            <NumField
              label="Altura"
              unit="cm"
              value={height}
              onChange={setHeight}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <NumField
              label="Peso real (cada volume)"
              unit="kg"
              value={weight}
              onChange={setWeight}
            />
            <NumField label="Volumes iguais" value={qty} onChange={setQty} />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">
              Modal / fator de cubagem
            </span>
            <Segmented<Modal>
              label="Modal de transporte"
              value={modal}
              onChange={setModal}
              options={[
                ...(
                  Object.keys(MODALS) as Exclude<Modal, 'personalizado'>[]
                ).map((k) => ({ value: k, label: MODALS[k].label })),
                { value: 'personalizado', label: 'Outro divisor' },
              ]}
            />
            {modal !== 'personalizado' && (
              <p className="text-xs text-muted">{MODALS[modal].note}</p>
            )}
          </div>
          {modal === 'rodoviario' && (
            <NumField
              label="Fator rodoviário"
              unit="kg/m³"
              value={density}
              onChange={setDensity}
              className="max-w-xs"
              hint="Confira na tabela da sua transportadora."
            />
          )}
          {modal === 'personalizado' && (
            <NumField
              label="Divisor"
              unit="cm³/kg"
              value={divisor}
              onChange={setDivisor}
              className="max-w-xs"
              hint="Ex.: 5.000 ou 6.000, conforme o contrato."
            />
          )}
        </div>
      </Panel>

      <Panel title="Resultado">
        <div aria-live="polite">
          {r ? (
            <>
              <StatGrid>
                <Stat
                  label="Peso taxado"
                  value={kg(r.charged)}
                  highlight
                  hint={
                    r.basis === 'cubado'
                      ? 'vale o peso cubado'
                      : 'vale o peso real'
                  }
                />
                <Stat label="Peso cubado" value={kg(r.cubed)} />
                <Stat label="Peso real" value={kg(r.real)} />
                <Stat
                  label="Volume"
                  value={`${formatNumber(r.volume, 4)} m³`}
                />
              </StatGrid>
              <p className="mt-4 text-sm text-muted">
                {factor.kind === 'divisor'
                  ? `Cubado = C × L × A ÷ ${formatNumber(factor.value, 0)}.`
                  : `Cubado = volume em m³ × ${formatNumber(factor.value, 0)} kg/m³.`}{' '}
                A transportadora cobra pelo maior entre o peso real e o cubado.
                {r.basis === 'cubado' &&
                  ' Uma caixa menor ou mais justa pode baixar o frete.'}
              </p>
            </>
          ) : (
            <p className="text-sm text-muted">
              Informe as três dimensões em cm.
            </p>
          )}
        </div>
        <EstimateNote>
          Cada empresa tem suas regras: algumas só aplicam a cubagem acima de
          certo peso ou tamanho, e arredondam as medidas ou o peso para cima.
          Confira a tabela do serviço antes de fechar o frete.
        </EstimateNote>
      </Panel>
    </div>
  );
}
