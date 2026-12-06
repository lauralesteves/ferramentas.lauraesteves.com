import { useId, useState } from 'react';
import { CopyButton, Field, Panel } from '../../../components/ui';
import { downloadText } from '../../../lib/download';
import { NumField } from '../_shared/b-NumField';
import { num } from '../_shared/b-num';
import { checkDocument } from './documento';
import {
  brl,
  buildContract,
  type ContractData,
  contractToHtml,
  contractToText,
} from './lib';

const today = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

const PAYMENTS = [
  'Pix',
  'transferência bancária',
  'cartão de crédito',
  'boleto bancário',
  'dinheiro',
];

function TextField({
  label,
  value,
  onChange,
  type = 'text',
  hint,
  placeholder,
  className,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  hint?: string;
  placeholder?: string;
  className?: string;
}) {
  const id = useId();
  return (
    <Field label={label} htmlFor={id} hint={hint} className={className}>
      <input
        id={id}
        type={type}
        className="input"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  );
}

function DocField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const kind = checkDocument(value);
  const hint =
    kind === 'cpf'
      ? 'CPF válido.'
      : kind === 'cnpj'
        ? 'CNPJ válido.'
        : kind === 'invalido'
          ? 'Confira: CPF ou CNPJ com dígito verificador inválido.'
          : 'Só números ou com pontuação.';
  return (
    <TextField label={label} value={value} onChange={onChange} hint={hint} />
  );
}

function printHtml(html: string) {
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.cssText =
    'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
  iframe.srcdoc = html;
  iframe.onload = () => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => iframe.remove(), 1000);
  };
  document.body.appendChild(iframe);
}

export default function ContratoDeFotografia() {
  const id = useId();
  const [f, setF] = useState({
    clientName: '',
    clientDoc: '',
    clientAddress: '',
    photoName: '',
    photoDoc: '',
    photoAddress: '',
    eventType: 'casamento',
    date: '',
    startTime: '16:00',
    hours: '6',
    location: '',
    deliverables:
      '400 fotos editadas em alta resolução\nGaleria online privada por 12 meses\nPendrive personalizado',
    deliveryDays: '60',
    total: '',
    payment: 'Pix',
    depositPct: '30',
    balanceDue: 'até 7 dias antes da data do evento',
    extraHour: '',
    cancelDays: '60',
    cancelPct: '50',
    portfolio: true,
    forum: '',
    signCity: '',
    signDate: today(),
  });
  type Key = keyof typeof f;
  const set = (k: Key) => (v: string) => setF({ ...f, [k]: v });

  const data: ContractData = {
    client: { name: f.clientName, doc: f.clientDoc, address: f.clientAddress },
    photographer: {
      name: f.photoName,
      doc: f.photoDoc,
      address: f.photoAddress,
    },
    eventType: f.eventType,
    date: f.date,
    startTime: f.startTime,
    hours: num(f.hours),
    location: f.location,
    deliverables: f.deliverables,
    deliveryDays: num(f.deliveryDays),
    total: num(f.total, Number.NaN),
    payment: f.payment,
    depositPct: num(f.depositPct),
    balanceDue: f.balanceDue,
    extraHour: num(f.extraHour),
    cancelDays: num(f.cancelDays),
    cancelPct: num(f.cancelPct),
    portfolio: f.portfolio,
    forum: f.forum,
    signCity: f.signCity,
    signDate: f.signDate,
  };
  const contract = buildContract(data);
  const text = contractToText(contract);
  const html = contractToHtml(contract);
  const total = num(f.total, Number.NaN);
  const deposit = total > 0 ? (total * num(f.depositPct)) / 100 : 0;

  return (
    <div className="flex flex-col gap-4">
      <p
        role="note"
        className="rounded-xl border border-amber/30 bg-amber/5 p-3 text-sm text-muted"
      >
        <strong className="text-amber">Atenção:</strong> este é um modelo
        genérico de contrato e não substitui a orientação de um advogado. Revise
        as cláusulas para o seu caso antes de assinar.
      </p>

      <div className="grid gap-4 xl:grid-cols-2">
        <div className="flex flex-col gap-4">
          <Panel title="Contratante (cliente)">
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField
                label="Nome completo ou razão social"
                value={f.clientName}
                onChange={set('clientName')}
              />
              <DocField
                label="CPF ou CNPJ"
                value={f.clientDoc}
                onChange={set('clientDoc')}
              />
              <TextField
                label="Endereço"
                value={f.clientAddress}
                onChange={set('clientAddress')}
                className="sm:col-span-2"
              />
            </div>
          </Panel>
          <Panel title="Contratado (fotógrafo)">
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField
                label="Nome completo ou razão social"
                value={f.photoName}
                onChange={set('photoName')}
              />
              <DocField
                label="CPF ou CNPJ"
                value={f.photoDoc}
                onChange={set('photoDoc')}
              />
              <TextField
                label="Endereço"
                value={f.photoAddress}
                onChange={set('photoAddress')}
                className="sm:col-span-2"
              />
            </div>
          </Panel>
          <Panel title="Evento e entrega">
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField
                label="Tipo de evento"
                value={f.eventType}
                onChange={set('eventType')}
                placeholder="casamento, aniversário, ensaio…"
              />
              <TextField
                label="Local"
                value={f.location}
                onChange={set('location')}
              />
              <TextField
                label="Data do evento"
                type="date"
                value={f.date}
                onChange={set('date')}
              />
              <TextField
                label="Horário de início"
                type="time"
                value={f.startTime}
                onChange={set('startTime')}
              />
              <NumField
                label="Horas de cobertura"
                unit="h"
                value={f.hours}
                onChange={set('hours')}
              />
              <NumField
                label="Prazo de entrega"
                unit="dias"
                value={f.deliveryDays}
                onChange={set('deliveryDays')}
              />
              <Field
                label="Entregáveis, um por linha"
                htmlFor={`${id}-ent`}
                className="sm:col-span-2"
              >
                <textarea
                  id={`${id}-ent`}
                  className="input !min-h-28"
                  value={f.deliverables}
                  onChange={(e) => set('deliverables')(e.target.value)}
                />
              </Field>
            </div>
          </Panel>
          <Panel title="Pagamento e cancelamento">
            <div className="grid gap-3 sm:grid-cols-2">
              <NumField
                label="Valor total"
                unit="R$"
                value={f.total}
                onChange={set('total')}
                hint={total > 0 ? brl(total) : undefined}
              />
              <Field label="Forma de pagamento" htmlFor={`${id}-pag`}>
                <select
                  id={`${id}-pag`}
                  className="input"
                  value={f.payment}
                  onChange={(e) => set('payment')(e.target.value)}
                >
                  {PAYMENTS.map((p) => (
                    <option key={p} value={p}>
                      {p[0].toUpperCase() + p.slice(1)}
                    </option>
                  ))}
                </select>
              </Field>
              <NumField
                label="Sinal"
                unit="%"
                value={f.depositPct}
                onChange={set('depositPct')}
                hint={
                  deposit > 0
                    ? `${brl(deposit)} na assinatura`
                    : 'Use 0 para sem sinal.'
                }
              />
              <TextField
                label="Saldo será pago"
                value={f.balanceDue}
                onChange={set('balanceDue')}
              />
              <NumField
                label="Valor da hora extra"
                unit="R$"
                value={f.extraHour}
                onChange={set('extraHour')}
              />
              <div />
              <NumField
                label="Antecedência mínima para cancelar"
                unit="dias"
                value={f.cancelDays}
                onChange={set('cancelDays')}
                hint="Antes disso, perde-se só o sinal."
              />
              <NumField
                label="Multa por cancelamento tardio"
                unit="%"
                value={f.cancelPct}
                onChange={set('cancelPct')}
                hint="Sobre o valor total."
              />
            </div>
          </Panel>
          <Panel title="Imagem, foro e assinatura">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="flex items-start gap-2 text-sm sm:col-span-2">
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={f.portfolio}
                  onChange={(e) => setF({ ...f, portfolio: e.target.checked })}
                />
                Cliente autoriza o uso das fotos no portfólio e na divulgação do
                fotógrafo
              </label>
              <TextField
                label="Foro (comarca)"
                value={f.forum}
                onChange={set('forum')}
                placeholder="Ex.: Belo Horizonte/MG"
              />
              <TextField
                label="Cidade da assinatura"
                value={f.signCity}
                onChange={set('signCity')}
              />
              <TextField
                label="Data da assinatura"
                type="date"
                value={f.signDate}
                onChange={set('signDate')}
              />
            </div>
          </Panel>
        </div>

        <Panel
          title="Contrato"
          className="xl:sticky xl:top-20 xl:self-start"
          actions={
            <div className="flex flex-wrap gap-2">
              <CopyButton value={text} label="Copiar" />
              <button
                type="button"
                className="btn btn-ghost !min-h-9 !px-3 text-sm"
                onClick={() => downloadText(text, 'contrato-fotografia.txt')}
              >
                .txt
              </button>
              <button
                type="button"
                className="btn btn-ghost !min-h-9 !px-3 text-sm"
                onClick={() =>
                  downloadText(html, 'contrato-fotografia.html', 'text/html')
                }
              >
                .html
              </button>
              <button
                type="button"
                className="btn btn-ghost !min-h-9 !px-3 text-sm"
                onClick={() => printHtml(html)}
              >
                Imprimir
              </button>
            </div>
          }
        >
          <article
            aria-label="Prévia do contrato"
            className="max-h-[75vh] overflow-y-auto rounded-xl bg-white p-5 font-serif text-sm leading-relaxed text-neutral-900"
          >
            <h3 className="mb-4 text-center font-serif text-base font-bold">
              {contract.title}
            </h3>
            {contract.intro.map((p) => (
              <p key={p} className="mb-2 text-justify">
                {p}
              </p>
            ))}
            {contract.clauses.map((c) => (
              <section key={c.heading} className="mt-4">
                <h4 className="mb-1 font-serif font-bold">{c.heading}</h4>
                {c.paragraphs.map((p, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: parágrafos podem se repetir
                  <p key={i} className="mb-1.5 text-justify">
                    {p}
                  </p>
                ))}
              </section>
            ))}
            <p className="mt-6">{contract.signatures[0]}</p>
            <div className="mt-10 grid gap-8 sm:grid-cols-2">
              {contract.signatures.slice(1).map((s) => (
                <p
                  key={s}
                  className="border-t border-neutral-900 pt-1 text-center text-xs"
                >
                  {s}
                </p>
              ))}
            </div>
          </article>
        </Panel>
      </div>
    </div>
  );
}
