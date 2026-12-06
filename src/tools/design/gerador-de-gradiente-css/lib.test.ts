import { describe, expect, it } from 'vitest';
import {
  type Gradient,
  gradientCss,
  gradientValue,
  midColor,
  newStop,
  stopColor,
} from './lib';

const base: Gradient = {
  type: 'linear',
  angle: 90,
  shape: 'circle',
  x: 50,
  y: 50,
  repeating: false,
  stops: [
    { id: 2, color: '#A955FF', position: 100, opacity: 100 },
    { id: 1, color: '#00f0f9', position: 0, opacity: 100 },
  ],
};

describe('gradientValue', () => {
  it('linear ordena as paradas pela posição', () => {
    expect(gradientValue(base)).toBe(
      'linear-gradient(90deg, #00f0f9 0%, #a955ff 100%)',
    );
  });
  it('radial e cônico usam o centro', () => {
    expect(
      gradientValue({
        ...base,
        type: 'radial',
        shape: 'ellipse',
        x: 30,
        y: 70,
      }),
    ).toBe('radial-gradient(ellipse at 30% 70%, #00f0f9 0%, #a955ff 100%)');
    expect(gradientValue({ ...base, type: 'conic', angle: 450 })).toBe(
      'conic-gradient(from 90deg at 50% 50%, #00f0f9 0%, #a955ff 100%)',
    );
  });
  it('versão repetida', () => {
    expect(gradientValue({ ...base, repeating: true })).toMatch(
      /^repeating-linear-gradient/,
    );
  });
});

it('stopColor usa rgb com alfa quando há transparência', () => {
  expect(stopColor({ id: 1, color: '#ff0000', position: 0, opacity: 50 })).toBe(
    'rgb(255 0 0 / 50%)',
  );
});

it('gradientCss inclui cor sólida de reserva', () => {
  expect(gradientCss(base)).toBe(
    'background: #00f0f9;\nbackground: linear-gradient(90deg, #00f0f9 0%, #a955ff 100%);',
  );
});

describe('newStop', () => {
  it('entra no maior vão com a cor média', () => {
    const stop = newStop(base.stops, 3);
    expect(stop.position).toBe(50);
    expect(stop.color).toBe(midColor('#00f0f9', '#a955ff'));
  });
  it('midColor faz a média por canal', () => {
    expect(midColor('#000000', '#ffffff')).toBe('#808080');
  });
});
