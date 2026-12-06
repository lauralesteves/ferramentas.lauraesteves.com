/** Junta tudo: posiciona na mesa, fatia e gera o G-code. */

import { type GcodeStats, generateGcode } from './gcode';
import type { ResolvedSettings } from './settings';
import { type Layer, sliceModel } from './slicer';
import { computeBounds, placeOnBed } from './stl';

export interface PipelineResult {
  gcode: string;
  stats: GcodeStats;
  layers: Layer[];
  warnings: string[];
  size: [number, number, number];
}

export function runPipeline(
  positions: Float32Array,
  settings: ResolvedSettings,
  name: string,
  onProgress?: (fraction: number) => void,
): PipelineResult {
  const placed = placeOnBed(
    positions,
    settings.scale,
    settings.bedX,
    settings.bedY,
  );
  const { min, max } = computeBounds(placed);
  const size: [number, number, number] = [
    max[0] - min[0],
    max[1] - min[1],
    max[2] - min[2],
  ];
  const warnings: string[] = [];
  if (size[0] > settings.bedX || size[1] > settings.bedY) {
    warnings.push(
      'O modelo é maior que a mesa. Reduza a escala ou confira as medidas da mesa.',
    );
  }
  if (size[2] < settings.firstLayerHeight) {
    warnings.push('O modelo é mais baixo que a primeira camada.');
  }

  const { layers, openLoops } = sliceModel(
    placed,
    {
      layerHeight: settings.layerHeight,
      firstLayerHeight: settings.firstLayerHeight,
      lineWidth: settings.lineWidth,
      perimeters: settings.perimeters,
      infillPercent: settings.infillPercent,
      bottomLayers: settings.bottomLayers,
      topLayers: settings.topLayers,
    },
    (f) => onProgress?.(f * 0.9),
  );
  if (openLoops > 0) {
    warnings.push(
      `${openLoops} contorno(s) não fecharam: a malha parece ter furos ou faces soltas. Conserte o STL (por exemplo no Meshmixer ou no PrusaSlicer) para um resultado melhor.`,
    );
  }
  const empty = layers.filter((layer) => layer.paths.length === 0).length;
  if (layers.length && empty === layers.length) {
    warnings.push(
      'Nenhuma camada gerou caminhos. O modelo pode ser fino demais para o bico ou estar com a malha aberta.',
    );
  }

  const { gcode, stats } = generateGcode(
    layers,
    {
      nozzleTemp: settings.nozzleTemp,
      bedTemp: settings.bedTemp,
      filamentDiameter: settings.filamentDiameter,
      lineWidth: settings.lineWidth,
      printSpeed: settings.printSpeed,
      travelSpeed: settings.travelSpeed,
      retraction: settings.retraction,
      bedX: settings.bedX,
      bedY: settings.bedY,
      density: 1.24,
    },
    [
      `Modelo: ${name.replace(/[^\x20-\x7e]/g, '_')}`,
      `Altura de camada: ${settings.layerHeight} mm (primeira ${settings.firstLayerHeight} mm)`,
      `Bico: ${settings.nozzle} mm, largura de extrusao ${settings.lineWidth} mm`,
      `Perimetros: ${settings.perimeters}, preenchimento: ${settings.infillPercent}%`,
      `Filamento: ${settings.filamentDiameter} mm`,
    ],
  );
  onProgress?.(1);
  return { gcode, stats, layers, warnings, size };
}
