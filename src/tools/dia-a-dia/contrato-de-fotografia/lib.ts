import { formatDocument } from './documento';
import { reaisPorExtenso } from './extenso';

export interface Party {
  name: string;
  doc: string;
  address: string;
}

export interface ContractData {
  client: Party;
  photographer: Party;
  eventType: string;
  date: string; // AAAA-MM-DD
  startTime: string; // HH:MM
  hours: number;
  location: string;
  deliverables: string;
  deliveryDays: number;
  total: number;
  payment: string;
  depositPct: number;
  balanceDue: string;
  extraHour: number;
  cancelDays: number;
  cancelPct: number;
  portfolio: boolean;
  forum: string;
  signCity: string;
  signDate: string; // AAAA-MM-DD
}

export interface Clause {
  heading: string;
  paragraphs: string[];
}

export interface Contract {
  title: string;
  intro: string[];
  clauses: Clause[];
  signatures: string[];
}

const blank = (s: string, size = 20) =>
  s.trim() ? s.trim() : '_'.repeat(size);

const MONTHS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

export function dateLong(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return '____ de __________ de ______';
  return `${Number(m[3])} de ${MONTHS[Number(m[2]) - 1]} de ${m[1]}`;
}

export const brl = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const money = (v: number) =>
  Number.isFinite(v) && v > 0
    ? `${brl(v)} (${reaisPorExtenso(v)})`
    : 'R$ ________';

const party = (p: Party, role: string) =>
  `${blank(p.name, 30)}, inscrito(a) no CPF/CNPJ sob o nº ${blank(formatDocument(p.doc), 18)}, com endereço em ${blank(p.address, 30)}, doravante denominado(a) ${role}`;

const num = (v: number, fallback = '___') =>
  Number.isFinite(v) && v > 0
    ? v.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
    : fallback;

export function buildContract(d: ContractData): Contract {
  const deposit =
    Number.isFinite(d.total) && d.total > 0 && d.depositPct > 0
      ? (d.total * d.depositPct) / 100
      : 0;
  const balance =
    Number.isFinite(d.total) && d.total > 0 ? d.total - deposit : 0;
  const deliverables = d.deliverables
    .split('\n')
    .map((l) => l.replace(/^[-•*]\s*/, '').trim())
    .filter(Boolean);

  const clauses: Clause[] = [
    {
      heading: 'Cláusula 1ª – Do objeto',
      paragraphs: [
        `O presente contrato tem por objeto a prestação de serviços de fotografia pelo CONTRATADO no evento ${blank(d.eventType)}, a ser realizado em ${dateLong(d.date)}, com início às ${blank(d.startTime, 5)}, no local ${blank(d.location, 30)}.`,
        `A cobertura terá duração de ${num(d.hours)} hora(s), contadas a partir do horário de início acordado.`,
      ],
    },
    {
      heading: 'Cláusula 2ª – Dos entregáveis e do prazo',
      paragraphs: [
        'O CONTRATADO entregará ao CONTRATANTE:',
        ...(deliverables.length
          ? deliverables.map((l) => `• ${l}`)
          : ['• ______________________________']),
        `A entrega será feita em até ${num(d.deliveryDays)} dias corridos após a data do evento. A seleção e a edição das imagens seguem o estilo artístico do CONTRATADO, e arquivos brutos (RAW) não fazem parte da entrega, salvo acordo por escrito.`,
      ],
    },
    {
      heading: 'Cláusula 3ª – Do valor e da forma de pagamento',
      paragraphs: [
        `Pelos serviços, o CONTRATANTE pagará ao CONTRATADO o valor total de ${money(d.total)}, por meio de ${blank(d.payment)}.`,
        deposit > 0
          ? `A título de sinal e reserva da data, o CONTRATANTE pagará ${num(d.depositPct)}% do valor, ou seja, ${money(deposit)}, na assinatura deste contrato. O saldo de ${money(balance)} será pago ${blank(d.balanceDue)}.`
          : `O pagamento será feito ${blank(d.balanceDue)}.`,
        d.extraHour > 0
          ? `Horas adicionais de cobertura, se solicitadas no dia do evento e aceitas pelo CONTRATADO, custarão ${money(d.extraHour)} por hora ou fração.`
          : 'Horas adicionais de cobertura dependerão de acordo prévio entre as partes.',
        'O atraso no pagamento sujeitará o CONTRATANTE a multa de 2% e juros de 1% ao mês sobre o valor devido, e o CONTRATADO poderá reter a entrega até a quitação.',
      ],
    },
    {
      heading: 'Cláusula 4ª – Das obrigações das partes',
      paragraphs: [
        'O CONTRATADO se compromete a comparecer no horário combinado com equipamento adequado e reserva, e a guardar cópia de segurança das imagens por pelo menos 90 dias após a entrega.',
        'O CONTRATANTE se compromete a garantir o acesso do CONTRATADO ao local, informar as regras do espaço e indicar as pessoas e os momentos prioritários do evento.',
      ],
    },
    {
      heading: 'Cláusula 5ª – Do cancelamento e da remarcação',
      paragraphs: [
        `Em caso de cancelamento pelo CONTRATANTE com antecedência de ${num(d.cancelDays)} dias ou mais da data do evento, o sinal não será devolvido, por compensar a reserva da data. Com antecedência menor, será devida multa de ${num(d.cancelPct)}% sobre o valor total, descontado o sinal já pago.`,
        'Em caso de cancelamento pelo CONTRATADO, este devolverá integralmente os valores recebidos e se esforçará para indicar outro profissional de qualidade equivalente.',
        'A remarcação da data poderá ser feita uma vez, sem custo, conforme a disponibilidade do CONTRATADO. Casos fortuitos e de força maior serão resolvidos de boa-fé entre as partes.',
      ],
    },
    {
      heading: 'Cláusula 6ª – Dos direitos autorais e de imagem',
      paragraphs: [
        'Os direitos autorais sobre as fotografias pertencem ao CONTRATADO, nos termos da Lei nº 9.610/1998. O CONTRATANTE recebe licença de uso pessoal e não comercial das imagens, incluindo impressão e publicação em redes sociais com o crédito do fotógrafo.',
        d.portfolio
          ? 'O CONTRATANTE autoriza o CONTRATADO a usar uma seleção das imagens em portfólio, site, redes sociais e materiais de divulgação próprios, sem fins de venda das imagens a terceiros. Esta autorização pode ser revogada por escrito para usos futuros.'
          : 'O CONTRATADO não usará as imagens em portfólio ou divulgação sem autorização prévia e por escrito do CONTRATANTE.',
      ],
    },
    {
      heading: 'Cláusula 7ª – Da proteção de dados (LGPD)',
      paragraphs: [
        'As partes tratarão os dados pessoais envolvidos neste contrato, inclusive as imagens das pessoas fotografadas, conforme a Lei nº 13.709/2018 (LGPD), apenas para a execução deste contrato e para as finalidades aqui autorizadas.',
        'O CONTRATADO adotará medidas razoáveis de segurança para guardar as imagens e os dados, e não os compartilhará com terceiros além dos necessários à prestação do serviço (como laboratório e serviço de galeria online). O titular pode pedir acesso, correção ou exclusão de seus dados, respeitados os prazos legais de guarda.',
      ],
    },
    {
      heading: 'Cláusula 8ª – Do foro',
      paragraphs: [
        `As partes elegem o foro da comarca de ${blank(d.forum)} para resolver eventuais questões deste contrato, com renúncia a qualquer outro, por mais privilegiado que seja.`,
      ],
    },
  ];

  return {
    title: 'CONTRATO DE PRESTAÇÃO DE SERVIÇOS FOTOGRÁFICOS',
    intro: [
      `CONTRATANTE: ${party(d.client, 'CONTRATANTE')}.`,
      `CONTRATADO: ${party(d.photographer, 'CONTRATADO')}.`,
      'As partes acima identificadas têm entre si justo e acertado o presente contrato, que se regerá pelas cláusulas seguintes.',
    ],
    clauses,
    signatures: [
      `${blank(d.signCity)}, ${dateLong(d.signDate)}.`,
      `CONTRATANTE: ${blank(d.client.name, 30)}`,
      `CONTRATADO: ${blank(d.photographer.name, 30)}`,
    ],
  };
}

export function contractToText(c: Contract): string {
  const lines: string[] = [c.title, '', ...c.intro.flatMap((p) => [p, ''])];
  for (const cl of c.clauses)
    lines.push(cl.heading.toUpperCase(), ...cl.paragraphs, '');
  lines.push(
    c.signatures[0],
    '',
    '',
    '________________________________________',
    c.signatures[1],
    '',
    '',
    '________________________________________',
    c.signatures[2],
    '',
  );
  lines.push(
    '',
    'Testemunhas:',
    '1. ______________________________  CPF: ______________',
    '2. ______________________________  CPF: ______________',
  );
  return lines.join('\n');
}

const esc = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export function contractToHtml(c: Contract): string {
  const body = [
    `<h1>${esc(c.title)}</h1>`,
    ...c.intro.map((p) => `<p>${esc(p)}</p>`),
    ...c.clauses.flatMap((cl) => [
      `<h2>${esc(cl.heading)}</h2>`,
      ...cl.paragraphs.map((p) => `<p>${esc(p)}</p>`),
    ]),
    `<p class="local">${esc(c.signatures[0])}</p>`,
    `<div class="ass"><div><span></span>${esc(c.signatures[1])}</div><div><span></span>${esc(c.signatures[2])}</div></div>`,
    '<p>Testemunhas:</p><div class="ass"><div><span></span>Nome e CPF</div><div><span></span>Nome e CPF</div></div>',
  ].join('\n');
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>${esc(c.title)}</title>
<style>
body{font-family:Georgia,'Times New Roman',serif;max-width:46rem;margin:2rem auto;padding:0 1.5rem;line-height:1.6;color:#111;background:#fff}
h1{font-size:1.25rem;text-align:center;margin-bottom:2rem}
h2{font-size:1rem;margin-top:1.5rem}
p{text-align:justify;margin:.5rem 0}
.local{margin-top:2rem}
.ass{display:flex;gap:2rem;margin-top:3rem;flex-wrap:wrap}
.ass div{flex:1;min-width:14rem;text-align:center;font-size:.9rem}
.ass span{display:block;border-top:1px solid #111;margin-bottom:.25rem}
@page{margin:2cm}
</style>
</head>
<body>
${body}
</body>
</html>`;
}
