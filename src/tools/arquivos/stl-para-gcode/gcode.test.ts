import { describe, expect, it } from 'vitest';
import { boxTriangles } from './fixtures';
import { runPipeline } from './pipeline';
import { DEFAULT_FORM, resolveSettings } from './settings';
import { layerHeights, sliceModel } from './slicer';

const cube = Float32Array.from(boxTriangles(20, 20, 10));
const { settings } = resolveSettings(DEFAULT_FORM);

describe('layerHeights', () => {
  it('primeira camada e depois passos iguais', () => {
    const h = layerHeights(1, 0.3, 0.2);
    expect(h.map((l) => l.z)).toEqual([0.3, 0.5, 0.7, 0.9]);
    expect(h[0].height).toBe(0.3);
  });
});

describe('sliceModel', () => {
  it('cubo gera perímetros quadrados, sólido embaixo/em cima e preenchimento no meio', () => {
    const { layers, openLoops } = sliceModel(cube, {
      layerHeight: 0.2,
      firstLayerHeight: 0.3,
      lineWidth: 0.45,
      perimeters: 2,
      infillPercent: 20,
      bottomLayers: 3,
      topLayers: 4,
    });
    expect(openLoops).toBe(0);
    expect(layers.length).toBe(49);
    const middle = layers[25];
    const external = middle.paths.filter((p) => p.kind === 'externo');
    expect(external).toHaveLength(1);
    expect(external[0].points).toHaveLength(8);
    const xs = external[0].points.filter((_, i) => i % 2 === 0);
    expect(Math.min(...xs)).toBeCloseTo(0.225);
    expect(Math.max(...xs)).toBeCloseTo(19.775);
    expect(middle.paths.filter((p) => p.kind === 'perimetro')).toHaveLength(1);
    expect(middle.paths.some((p) => p.kind === 'preenchimento')).toBe(true);
    expect(middle.paths.some((p) => p.kind === 'solido')).toBe(false);
    expect(layers[0].paths.some((p) => p.kind === 'solido')).toBe(true);
    expect(layers[0].paths.some((p) => p.kind === 'preenchimento')).toBe(false);
    expect(layers.at(-1)?.paths.some((p) => p.kind === 'solido')).toBe(true);
  });
});

describe('runPipeline / G-code', () => {
  const result = runPipeline(cube, settings, 'cubo');
  const lines = result.gcode.split('\n');

  it('cabeçalho Marlin com temperaturas', () => {
    expect(lines).toContain('G21 ; unidades em milimetros');
    expect(lines).toContain('M82 ; extrusao absoluta');
    expect(result.gcode).toContain('M104 S205');
    expect(result.gcode).toContain('M109 S205');
    expect(result.gcode).toContain('M140 S60');
    expect(result.gcode).toContain('M190 S60');
    expect(result.gcode).toContain('G28');
    expect(result.gcode).toMatch(/M104 S0[\s\S]*M140 S0[\s\S]*M84/);
  });

  it('E nunca diminui nos movimentos de extrusão', () => {
    let last = -Infinity;
    let resetSeen = false;
    for (const line of lines) {
      if (line.startsWith('G92 E0')) {
        last = 0;
        resetSeen = true;
        continue;
      }
      const m = /^G1 X\S+ Y\S+ E(-?[\d.]+)/.exec(line);
      if (m) {
        const e = Number(m[1]);
        expect(e).toBeGreaterThanOrEqual(last);
        last = e;
      }
    }
    expect(resetSeen).toBe(true);
    expect(last).toBeGreaterThan(0);
  });

  it('peça centralizada na mesa e estatísticas coerentes', () => {
    expect(result.size[0]).toBeCloseTo(20);
    const xs = lines
      .filter((l) => /^G1 X/.test(l))
      .map((l) => Number(/X([\d.]+)/.exec(l)?.[1]))
      .filter((x) => x > 50);
    expect(Math.min(...xs)).toBeGreaterThan(99);
    expect(Math.max(...xs)).toBeLessThan(121);
    expect(result.stats.layers).toBe(49);
    // 20×20×10 mm = 4 cm³ de casca + preenchimento: menos que um bloco maciço.
    expect(result.stats.grams).toBeGreaterThan(1);
    expect(result.stats.grams).toBeLessThan(5.5);
    expect(result.stats.seconds).toBeGreaterThan(60);
    expect(result.warnings).toEqual([]);
  });
});

describe('resolveSettings', () => {
  it('aceita vírgula e acusa valores fora da faixa', () => {
    expect(resolveSettings(DEFAULT_FORM).errors).toEqual([]);
    expect(settings.lineWidth).toBeCloseTo(0.45);
    const bad = resolveSettings({
      ...DEFAULT_FORM,
      nozzleTemp: '400',
      perimeters: '1,5',
    });
    expect(bad.errors).toHaveLength(2);
  });
});
