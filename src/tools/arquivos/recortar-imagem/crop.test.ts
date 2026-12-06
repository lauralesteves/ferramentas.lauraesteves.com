import { describe, expect, it } from 'vitest';
import {
  clampRect,
  fitAspect,
  moveRect,
  rectFromPoints,
  resizeRect,
  setDimension,
} from './crop';

const W = 1000;
const H = 500;

describe('clampRect', () => {
  it('mantém dentro da imagem e arredonda', () => {
    expect(
      clampRect({ x: -10, y: 480.4, width: 50.6, height: 40 }, W, H),
    ).toEqual({ x: 0, y: 460, width: 51, height: 40 });
    expect(clampRect({ x: 0, y: 0, width: 5000, height: 0 }, W, H)).toEqual({
      x: 0,
      y: 0,
      width: 1000,
      height: 1,
    });
  });
});

describe('moveRect', () => {
  it('para nas bordas', () => {
    const r = { x: 900, y: 0, width: 100, height: 100 };
    expect(moveRect(r, 50, -20, W, H)).toEqual(r);
    expect(moveRect(r, -100, 30, W, H)).toEqual({ ...r, x: 800, y: 30 });
  });
});

describe('fitAspect', () => {
  it('livre devolve a imagem toda', () => {
    expect(fitAspect(W, H, null)).toEqual({ x: 0, y: 0, width: W, height: H });
  });
  it('1:1 centraliza', () => {
    expect(fitAspect(W, H, 1)).toEqual({
      x: 250,
      y: 0,
      width: 500,
      height: 500,
    });
  });
  it('9:16 cabe na altura', () => {
    const r = fitAspect(W, H, 9 / 16);
    expect(r.height).toBe(500);
    expect(r.width).toBe(281);
  });
});

describe('resizeRect livre', () => {
  const start = { x: 100, y: 100, width: 200, height: 100 };
  it('alça sudeste cresce', () => {
    expect(resizeRect(start, 'se', 50, 20, W, H, null)).toEqual({
      x: 100,
      y: 100,
      width: 250,
      height: 120,
    });
  });
  it('alça oeste mantém a direita parada', () => {
    expect(resizeRect(start, 'w', -150, 0, W, H, null)).toEqual({
      x: 0,
      y: 100,
      width: 300,
      height: 100,
    });
  });
  it('não inverte nem zera', () => {
    const r = resizeRect(start, 'e', -500, 0, W, H, null);
    expect(r.width).toBe(1);
    expect(r.x).toBe(100);
  });
});

describe('resizeRect com proporção', () => {
  it('canto respeita a proporção e o limite', () => {
    const start = { x: 0, y: 0, width: 100, height: 100 };
    expect(resizeRect(start, 'se', 1000, 10, W, H, 1)).toEqual({
      x: 0,
      y: 0,
      width: 500,
      height: 500,
    });
  });
  it('canto noroeste ancora no sudeste', () => {
    const start = { x: 400, y: 200, width: 160, height: 90 };
    const r = resizeRect(start, 'nw', -160, 0, W, H, 16 / 9);
    expect(r.x + r.width).toBe(560);
    expect(r.y + r.height).toBe(290);
    expect(r.width).toBe(320);
    expect(r.height).toBe(180);
  });
  it('borda leste ajusta a altura centralizada', () => {
    const start = { x: 100, y: 200, width: 100, height: 100 };
    const r = resizeRect(start, 'e', 100, 0, W, H, 1);
    expect(r).toEqual({ x: 100, y: 150, width: 200, height: 200 });
  });
});

describe('rectFromPoints', () => {
  it('desenha em qualquer direção', () => {
    expect(rectFromPoints(300, 300, 100, 200, W, H, null)).toEqual({
      x: 100,
      y: 200,
      width: 200,
      height: 100,
    });
  });
  it('com proporção', () => {
    expect(rectFromPoints(0, 0, 160, 10, W, H, 16 / 9)).toEqual({
      x: 0,
      y: 0,
      width: 160,
      height: 90,
    });
  });
});

describe('setDimension', () => {
  it('ajusta o outro lado com proporção', () => {
    const r = { x: 0, y: 0, width: 100, height: 100 };
    expect(setDimension(r, 'width', 400, W, H, 4 / 3)).toEqual({
      x: 0,
      y: 0,
      width: 400,
      height: 300,
    });
  });
  it('limita ao tamanho da imagem', () => {
    const r = { x: 0, y: 0, width: 100, height: 100 };
    expect(setDimension(r, 'width', 2000, W, H, 1)).toEqual({
      x: 0,
      y: 0,
      width: 500,
      height: 500,
    });
  });
  it('ignora valores inválidos', () => {
    const r = { x: 0, y: 0, width: 100, height: 100 };
    expect(setDimension(r, 'height', Number.NaN, W, H, null)).toBe(r);
  });
});
