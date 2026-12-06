export type GradientType = 'linear' | 'radial' | 'conic';
export type RadialShape = 'circle' | 'ellipse';

export interface Stop {
  id: number;
  color: string;
  /** Posição em % (0 a 100). */
  position: number;
  /** Opacidade de 0 a 100. */
  opacity: number;
}

export interface Gradient {
  type: GradientType;
  angle: number;
  shape: RadialShape;
  /** Centro (radial e cônico), em %. */
  x: number;
  y: number;
  stops: Stop[];
  repeating: boolean;
}

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

/** Cor da parada em HEX ou, com transparência, em rgb(r g b / a). */
export function stopColor(stop: Stop): string {
  const opacity = clamp(Math.round(stop.opacity), 0, 100);
  if (opacity >= 100) return stop.color.toLowerCase();
  const n = Number.parseInt(stop.color.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgb(${r} ${g} ${b} / ${opacity}%)`;
}

export const sortStops = (stops: Stop[]) =>
  [...stops].sort((a, b) => a.position - b.position);

/** Só o valor: `linear-gradient(...)`. */
export function gradientValue(g: Gradient): string {
  const stops = sortStops(g.stops)
    .map((s) => `${stopColor(s)} ${clamp(Math.round(s.position), 0, 100)}%`)
    .join(', ');
  const prefix = g.repeating ? 'repeating-' : '';
  const angle = ((Math.round(g.angle) % 360) + 360) % 360;
  const at = `at ${Math.round(g.x)}% ${Math.round(g.y)}%`;
  if (g.type === 'linear') {
    return `${prefix}linear-gradient(${angle}deg, ${stops})`;
  }
  if (g.type === 'radial') {
    return `${prefix}radial-gradient(${g.shape} ${at}, ${stops})`;
  }
  return `${prefix}conic-gradient(from ${angle}deg ${at}, ${stops})`;
}

/** Declaração completa, com cor sólida de reserva. */
export function gradientCss(g: Gradient): string {
  const first = sortStops(g.stops)[0];
  const fallback = first ? first.color.toLowerCase() : '#000000';
  return `background: ${fallback};\nbackground: ${gradientValue(g)};`;
}

/** Cor intermediária entre duas paradas vizinhas (para inserir uma nova). */
export function midColor(a: string, b: string): string {
  const pa = Number.parseInt(a.slice(1), 16);
  const pb = Number.parseInt(b.slice(1), 16);
  const ch = (shift: number) =>
    Math.round((((pa >> shift) & 255) + ((pb >> shift) & 255)) / 2);
  return `#${[16, 8, 0]
    .map((s) => ch(s).toString(16).padStart(2, '0'))
    .join('')}`;
}

/** Nova parada no maior vão entre as existentes. */
export function newStop(stops: Stop[], id: number): Stop {
  const sorted = sortStops(stops);
  if (sorted.length === 0)
    return { id, color: '#00f0f9', position: 0, opacity: 100 };
  if (sorted.length === 1) {
    return { ...sorted[0], id, position: sorted[0].position > 50 ? 0 : 100 };
  }
  let best = 0;
  let bestGap = -1;
  for (let i = 0; i < sorted.length - 1; i += 1) {
    const gap = sorted[i + 1].position - sorted[i].position;
    if (gap > bestGap) {
      bestGap = gap;
      best = i;
    }
  }
  const a = sorted[best];
  const b = sorted[best + 1];
  return {
    id,
    color: midColor(a.color, b.color),
    position: Math.round((a.position + b.position) / 2),
    opacity: Math.round((a.opacity + b.opacity) / 2),
  };
}

export const PRESETS: {
  name: string;
  stops: [string, number][];
  angle: number;
}[] = [
  {
    name: 'Ciano e roxo',
    stops: [
      ['#00f0f9', 0],
      ['#a955ff', 100],
    ],
    angle: 90,
  },
  {
    name: 'Pôr do sol',
    stops: [
      ['#ff7e5f', 0],
      ['#feb47b', 100],
    ],
    angle: 135,
  },
  {
    name: 'Oceano',
    stops: [
      ['#2e3192', 0],
      ['#1bffff', 100],
    ],
    angle: 45,
  },
  {
    name: 'Floresta',
    stops: [
      ['#134e5e', 0],
      ['#71b280', 100],
    ],
    angle: 160,
  },
  {
    name: 'Algodão-doce',
    stops: [
      ['#fbc2eb', 0],
      ['#a6c1ee', 100],
    ],
    angle: 120,
  },
  {
    name: 'Brasa',
    stops: [
      ['#f12711', 0],
      ['#f5af19', 100],
    ],
    angle: 90,
  },
  {
    name: 'Arco-íris',
    stops: [
      ['#ff0000', 0],
      ['#ffa500', 20],
      ['#ffff00', 40],
      ['#00c853', 60],
      ['#2979ff', 80],
      ['#aa00ff', 100],
    ],
    angle: 90,
  },
  {
    name: 'Noite',
    stops: [
      ['#0f0f1a', 0],
      ['#222238', 50],
      ['#a955ff', 100],
    ],
    angle: 180,
  },
];
