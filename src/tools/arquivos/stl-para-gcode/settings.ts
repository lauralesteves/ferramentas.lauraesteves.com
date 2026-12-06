/** Parâmetros do formulário: valores padrão, leitura e validação. */

import { parseNumber } from '../../../lib/format';

export interface FormValues {
  scale: string;
  nozzle: string;
  layerHeight: string;
  firstLayerHeight: string;
  perimeters: string;
  infillPercent: string;
  bottomLayers: string;
  topLayers: string;
  nozzleTemp: string;
  bedTemp: string;
  filamentDiameter: string;
  printSpeed: string;
  travelSpeed: string;
  retraction: string;
  bedX: string;
  bedY: string;
}

export const DEFAULT_FORM: FormValues = {
  scale: '100',
  nozzle: '0,4',
  layerHeight: '0,2',
  firstLayerHeight: '0,3',
  perimeters: '2',
  infillPercent: '20',
  bottomLayers: '3',
  topLayers: '4',
  nozzleTemp: '205',
  bedTemp: '60',
  filamentDiameter: '1,75',
  printSpeed: '50',
  travelSpeed: '150',
  retraction: '5',
  bedX: '220',
  bedY: '220',
};

export interface ResolvedSettings {
  scale: number;
  nozzle: number;
  lineWidth: number;
  layerHeight: number;
  firstLayerHeight: number;
  perimeters: number;
  infillPercent: number;
  bottomLayers: number;
  topLayers: number;
  nozzleTemp: number;
  bedTemp: number;
  filamentDiameter: number;
  printSpeed: number;
  travelSpeed: number;
  retraction: number;
  bedX: number;
  bedY: number;
}

type Rule = {
  key: keyof FormValues;
  label: string;
  min: number;
  max: number;
  integer?: boolean;
};

const RULES: Rule[] = [
  { key: 'scale', label: 'Escala', min: 1, max: 1000 },
  { key: 'nozzle', label: 'Diâmetro do bico', min: 0.1, max: 2 },
  { key: 'layerHeight', label: 'Altura de camada', min: 0.04, max: 1.2 },
  { key: 'firstLayerHeight', label: 'Primeira camada', min: 0.04, max: 1.2 },
  { key: 'perimeters', label: 'Perímetros', min: 1, max: 10, integer: true },
  { key: 'infillPercent', label: 'Preenchimento', min: 0, max: 100 },
  {
    key: 'bottomLayers',
    label: 'Camadas sólidas inferiores',
    min: 0,
    max: 20,
    integer: true,
  },
  {
    key: 'topLayers',
    label: 'Camadas sólidas superiores',
    min: 0,
    max: 20,
    integer: true,
  },
  { key: 'nozzleTemp', label: 'Temperatura do bico', min: 150, max: 300 },
  { key: 'bedTemp', label: 'Temperatura da mesa', min: 0, max: 120 },
  { key: 'filamentDiameter', label: 'Diâmetro do filamento', min: 1, max: 3.5 },
  { key: 'printSpeed', label: 'Velocidade de impressão', min: 5, max: 300 },
  {
    key: 'travelSpeed',
    label: 'Velocidade de deslocamento',
    min: 10,
    max: 500,
  },
  { key: 'retraction', label: 'Retração', min: 0, max: 15 },
  { key: 'bedX', label: 'Largura da mesa', min: 50, max: 1000 },
  { key: 'bedY', label: 'Profundidade da mesa', min: 50, max: 1000 },
];

const fmt = (v: number) => v.toLocaleString('pt-BR');

export function resolveSettings(form: FormValues): {
  settings: ResolvedSettings;
  errors: string[];
} {
  const errors: string[] = [];
  const values = {} as Record<keyof FormValues, number>;
  for (const rule of RULES) {
    const value = parseNumber(form[rule.key]);
    values[rule.key] = value;
    if (!Number.isFinite(value)) {
      errors.push(`${rule.label}: informe um número.`);
    } else if (value < rule.min || value > rule.max) {
      errors.push(
        `${rule.label}: use um valor entre ${fmt(rule.min)} e ${fmt(rule.max)}.`,
      );
    } else if (rule.integer && !Number.isInteger(value)) {
      errors.push(`${rule.label}: use um número inteiro.`);
    }
  }
  if (errors.length === 0 && values.layerHeight > values.nozzle * 0.8 + 1e-9) {
    errors.push('Altura de camada: use no máximo 80% do diâmetro do bico.');
  }
  if (
    errors.length === 0 &&
    values.firstLayerHeight > values.nozzle * 0.9 + 1e-9
  ) {
    errors.push('Primeira camada: use no máximo 90% do diâmetro do bico.');
  }
  return {
    settings: {
      scale: values.scale / 100,
      nozzle: values.nozzle,
      lineWidth: Math.round(values.nozzle * 1.125 * 1000) / 1000,
      layerHeight: values.layerHeight,
      firstLayerHeight: values.firstLayerHeight,
      perimeters: values.perimeters,
      infillPercent: values.infillPercent,
      bottomLayers: values.bottomLayers,
      topLayers: values.topLayers,
      nozzleTemp: values.nozzleTemp,
      bedTemp: values.bedTemp,
      filamentDiameter: values.filamentDiameter,
      printSpeed: values.printSpeed,
      travelSpeed: values.travelSpeed,
      retraction: values.retraction,
      bedX: values.bedX,
      bedY: values.bedY,
    },
    errors,
  };
}
