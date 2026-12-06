/** Geração de G-code básico para Marlin (extrusão absoluta, M82). */

import type { Layer } from './slicer';

export interface PrintSettings {
  nozzleTemp: number;
  bedTemp: number;
  filamentDiameter: number;
  lineWidth: number;
  /** Velocidade de impressão em mm/s. */
  printSpeed: number;
  /** Velocidade de deslocamento em mm/s. */
  travelSpeed: number;
  /** Retração em mm (0 desliga). */
  retraction: number;
  bedX: number;
  bedY: number;
  /** Densidade do filamento em g/cm³ (PLA ≈ 1,24). */
  density: number;
}

export interface GcodeStats {
  layers: number;
  filamentMm: number;
  volumeMm3: number;
  grams: number;
  seconds: number;
}

const RETRACT_SPEED = 40; // mm/s
const Z_SPEED = 10; // mm/s
const MIN_TRAVEL_FOR_RETRACT = 2; // mm

/** Volume de um filete (modelo do Slic3r: retângulo com pontas arredondadas). */
export function extrusionVolume(
  length: number,
  width: number,
  height: number,
): number {
  const area = (width - height) * height + Math.PI * (height / 2) ** 2;
  return length * area;
}

const fmt = (v: number, digits = 3) => {
  const s = v.toFixed(digits);
  return s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s;
};

export function generateGcode(
  layers: Layer[],
  settings: PrintSettings,
  description: string[] = [],
): { gcode: string; stats: GcodeStats } {
  const lines: string[] = [];
  const filamentArea = Math.PI * (settings.filamentDiameter / 2) ** 2;
  const travelF = settings.travelSpeed * 60;
  const retractF = RETRACT_SPEED * 60;
  let e = 0;
  let totalE = 0;
  let seconds = 0;
  let x = 0;
  let y = 0;
  let z = 0;
  let retracted = false;

  const extrudeTo = (
    nx: number,
    ny: number,
    width: number,
    height: number,
    speed: number,
    withFeed: boolean,
  ) => {
    const length = Math.hypot(nx - x, ny - y);
    if (length < 1e-4) return;
    const de = extrusionVolume(length, width, height) / filamentArea;
    e += de;
    totalE += de;
    seconds += length / speed;
    lines.push(
      `G1 X${fmt(nx)} Y${fmt(ny)} E${fmt(e, 5)}${withFeed ? ` F${fmt(speed * 60, 0)}` : ''}`,
    );
    x = nx;
    y = ny;
  };

  const retract = () => {
    if (retracted || settings.retraction <= 0) return;
    lines.push(`G1 E${fmt(e - settings.retraction, 5)} F${retractF}`);
    seconds += settings.retraction / RETRACT_SPEED;
    retracted = true;
  };
  const unretract = () => {
    if (!retracted) return;
    lines.push(`G1 E${fmt(e, 5)} F${retractF}`);
    seconds += settings.retraction / RETRACT_SPEED;
    retracted = false;
  };
  const travelTo = (nx: number, ny: number) => {
    const length = Math.hypot(nx - x, ny - y);
    if (length < 1e-4) return;
    if (length > MIN_TRAVEL_FOR_RETRACT) retract();
    lines.push(`G0 X${fmt(nx)} Y${fmt(ny)} F${travelF}`);
    seconds += length / settings.travelSpeed;
    x = nx;
    y = ny;
  };

  lines.push(
    '; G-code gerado por ferramentas.lauraesteves.com (fatiador simples)',
    '; Firmware alvo: Marlin. Unidades em mm, temperaturas em graus C.',
    ...description.map((line) => `; ${line}`),
    `; Camadas: ${layers.length}`,
    'G21 ; unidades em milimetros',
    'G90 ; coordenadas absolutas',
    'M82 ; extrusao absoluta',
    'M107 ; ventoinha desligada',
    `M140 S${fmt(settings.bedTemp, 0)} ; aquece a mesa`,
    `M104 S${fmt(settings.nozzleTemp, 0)} ; aquece o bico`,
    'G28 ; home em todos os eixos',
    `M190 S${fmt(settings.bedTemp, 0)} ; espera a mesa`,
    `M109 S${fmt(settings.nozzleTemp, 0)} ; espera o bico`,
    'G92 E0',
    `G1 Z2 F${Z_SPEED * 60}`,
  );

  // Linha de purga na borda esquerda da mesa.
  const purgeH = 0.3;
  const purgeW = settings.lineWidth * 1.5;
  const purgeStart = Math.min(20, settings.bedY * 0.1);
  const purgeEnd = Math.min(settings.bedY - purgeStart, purgeStart + 100);
  lines.push('; linha de purga');
  lines.push(`G0 X3 Y${fmt(purgeStart)} Z${purgeH} F${travelF}`);
  x = 3;
  y = purgeStart;
  z = purgeH;
  extrudeTo(3, purgeEnd, purgeW, purgeH, 25, true);
  lines.push(`G0 X3.6 Y${fmt(purgeEnd)} F${travelF}`);
  x = 3.6;
  extrudeTo(3.6, purgeStart, purgeW, purgeH, 25, true);
  lines.push('G92 E0');
  e = 0;
  lines.push(`G1 Z2 F${Z_SPEED * 60}`);
  z = 2;

  layers.forEach((layer, index) => {
    lines.push(`;LAYER:${index}`, `; Z = ${fmt(layer.z)} mm`);
    if (index === 1) lines.push('M106 S255 ; ventoinha ligada');
    const speed =
      index === 0
        ? Math.min(settings.printSpeed, Math.max(settings.printSpeed * 0.5, 10))
        : settings.printSpeed;
    if (layer.paths.length && layer.paths[0].points.length >= 2) {
      // Desloca antes de baixar o Z para não arrastar na peça.
      retract();
      travelTo(layer.paths[0].points[0], layer.paths[0].points[1]);
    }
    lines.push(`G1 Z${fmt(layer.z)} F${Z_SPEED * 60}`);
    seconds += Math.abs(layer.z - z) / Z_SPEED;
    z = layer.z;

    for (const path of layer.paths) {
      const pts = path.points;
      if (pts.length < 4) continue;
      travelTo(pts[0], pts[1]);
      unretract();
      let first = true;
      for (let p = 2; p < pts.length; p += 2) {
        extrudeTo(
          pts[p],
          pts[p + 1],
          settings.lineWidth,
          layer.height,
          speed,
          first,
        );
        first = false;
      }
      if (path.closed) {
        extrudeTo(
          pts[0],
          pts[1],
          settings.lineWidth,
          layer.height,
          speed,
          first,
        );
      }
    }
  });

  retract();
  lines.push(
    '; fim',
    'G91 ; relativo',
    `G1 Z10 F${Z_SPEED * 60}`,
    'G90 ; absoluto',
    `G0 X0 Y${fmt(settings.bedY)} F${travelF} ; apresenta a peca`,
    'M107 ; ventoinha desligada',
    'M104 S0 ; desliga o bico',
    'M140 S0 ; desliga a mesa',
    'M84 ; desliga os motores',
    '',
  );

  const volumeMm3 = totalE * filamentArea;
  return {
    gcode: lines.join('\n'),
    stats: {
      layers: layers.length,
      filamentMm: totalE,
      volumeMm3,
      grams: (volumeMm3 / 1000) * settings.density,
      seconds: seconds * 1.15, // acelerações e esperas não modeladas
    },
  };
}
