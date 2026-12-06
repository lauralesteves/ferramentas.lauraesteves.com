import { describe, expect, it } from 'vitest';
import {
  buildContract,
  type ContractData,
  contractToHtml,
  contractToText,
  dateLong,
} from './lib';

const data: ContractData = {
  client: {
    name: 'Ana Souza',
    doc: '52998224725',
    address: 'Rua A, 1, São Paulo/SP',
  },
  photographer: {
    name: 'Foto Ltda',
    doc: '11222333000181',
    address: 'Rua B, 2',
  },
  eventType: 'casamento',
  date: '2027-03-20',
  startTime: '16:00',
  hours: 6,
  location: 'Espaço Jardim',
  deliverables: '- 400 fotos editadas\n- Galeria online',
  deliveryDays: 60,
  total: 5000,
  payment: 'Pix',
  depositPct: 30,
  balanceDue: 'até 7 dias antes do evento',
  extraHour: 400,
  cancelDays: 60,
  cancelPct: 50,
  portfolio: true,
  forum: 'São Paulo/SP',
  signCity: 'São Paulo',
  signDate: '2026-12-06',
};

describe('contrato', () => {
  it('monta o texto com valores e documentos formatados', () => {
    const txt = contractToText(buildContract(data));
    expect(txt).toContain('529.982.247-25');
    expect(txt).toContain('11.222.333/0001-81');
    expect(txt).toContain('20 de março de 2027');
    expect(txt).toContain('cinco mil reais');
    expect(txt).toContain('mil e quinhentos reais');
    expect(txt).toContain('• 400 fotos editadas');
    expect(txt).toContain('LGPD');
  });

  it('usa lacunas quando falta dado', () => {
    const txt = contractToText(
      buildContract({
        ...data,
        client: { name: '', doc: '', address: '' },
        total: Number.NaN,
      }),
    );
    expect(txt).toContain('____');
    expect(txt).toContain('R$ ________');
  });

  it('escapa HTML', () => {
    const html = contractToHtml(
      buildContract({ ...data, location: '<script>x</script>' }),
    );
    expect(html).not.toContain('<script>x');
    expect(html).toContain('&lt;script&gt;');
  });

  it('dateLong', () => {
    expect(dateLong('2026-01-05')).toBe('5 de janeiro de 2026');
    expect(dateLong('')).toContain('____');
  });
});
