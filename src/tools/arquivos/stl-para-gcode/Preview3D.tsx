import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { computeBounds } from './stl';

const MAX_PREVIEW_TRIANGLES = 60000;
const DEG = Math.PI / 180;

/** Prévia 3D sombreada em canvas 2D. Arraste ou use as setas para girar. */
export function Preview3D({ positions }: { positions: Float32Array }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [yaw, setYaw] = useState(-35);
  const [pitch, setPitch] = useState(25);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const total = positions.length / 9;
  const step = Math.max(1, Math.ceil(total / MAX_PREVIEW_TRIANGLES));

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    const frame = requestAnimationFrame(() => {
      const dpr = window.devicePixelRatio || 1;
      const width = el.clientWidth;
      const height = el.clientHeight;
      el.width = Math.round(width * dpr);
      el.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      drawMesh(ctx, positions, step, yaw * DEG, pitch * DEG, width, height);
    });
    return () => cancelAnimationFrame(frame);
  }, [positions, step, yaw, pitch]);

  const onKey = (event: KeyboardEvent<HTMLCanvasElement>) => {
    const delta = event.shiftKey ? 30 : 10;
    if (event.key === 'ArrowLeft') setYaw((v) => v - delta);
    else if (event.key === 'ArrowRight') setYaw((v) => v + delta);
    else if (event.key === 'ArrowUp') setPitch((v) => Math.min(90, v + delta));
    else if (event.key === 'ArrowDown')
      setPitch((v) => Math.max(-90, v - delta));
    else return;
    event.preventDefault();
  };

  return (
    <div>
      <canvas
        ref={canvas}
        tabIndex={0}
        role="img"
        aria-label="Prévia 3D do modelo. Use as setas do teclado para girar."
        className="h-64 w-full cursor-grab touch-none rounded-xl border border-line bg-bg sm:h-80"
        onKeyDown={onKey}
        onPointerDown={(event) => {
          drag.current = { x: event.clientX, y: event.clientY };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (!drag.current) return;
          const dx = event.clientX - drag.current.x;
          const dy = event.clientY - drag.current.y;
          drag.current = { x: event.clientX, y: event.clientY };
          setYaw((v) => v + dx * 0.5);
          setPitch((v) => Math.max(-90, Math.min(90, v + dy * 0.5)));
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
      />
      <p className="mt-2 text-xs text-muted">
        Arraste ou use as setas para girar.
        {step > 1 &&
          ` Prévia simplificada: mostrando 1 de cada ${step} triângulos.`}
      </p>
    </div>
  );
}

function drawMesh(
  ctx: CanvasRenderingContext2D,
  positions: Float32Array,
  step: number,
  yaw: number,
  pitch: number,
  width: number,
  height: number,
) {
  const { min, max } = computeBounds(positions);
  const cx = (min[0] + max[0]) / 2;
  const cy = (min[1] + max[1]) / 2;
  const cz = (min[2] + max[2]) / 2;
  const radius =
    Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / 2 || 1;
  const scale = (Math.min(width, height) * 0.45) / radius;
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);

  // Coordenadas de vista: sx (direita), su (cima), sd (profundidade, + perto).
  const project = (x: number, y: number, z: number) => {
    const x1 = x * cosY - y * sinY;
    const y1 = x * sinY + y * cosY;
    return [x1, z * cosP + y1 * sinP, -y1 * cosP + z * sinP];
  };

  const count = Math.floor(positions.length / 9 / step);
  const screen = new Float32Array(count * 6);
  const depth = new Float32Array(count);
  const shade = new Float32Array(count);
  const order = new Uint32Array(count);
  const light = [0.35, 0.55, 0.76];

  for (let n = 0; n < count; n++) {
    const o = n * step * 9;
    const pts: number[][] = [];
    for (let k = 0; k < 3; k++) {
      pts.push(
        project(
          positions[o + k * 3] - cx,
          positions[o + k * 3 + 1] - cy,
          positions[o + k * 3 + 2] - cz,
        ),
      );
    }
    const ux = pts[1][0] - pts[0][0];
    const uy = pts[1][1] - pts[0][1];
    const uz = pts[1][2] - pts[0][2];
    const vx = pts[2][0] - pts[0][0];
    const vy = pts[2][1] - pts[0][1];
    const vz = pts[2][2] - pts[0][2];
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    shade[n] = Math.abs((nx * light[0] + ny * light[1] + nz * light[2]) / len);
    depth[n] = (pts[0][2] + pts[1][2] + pts[2][2]) / 3;
    order[n] = n;
    for (let k = 0; k < 3; k++) {
      screen[n * 6 + k * 2] = width / 2 + pts[k][0] * scale;
      screen[n * 6 + k * 2 + 1] = height / 2 - pts[k][1] * scale;
    }
  }
  order.sort((a, b) => depth[a] - depth[b]);

  for (const n of order) {
    const s = 0.25 + 0.75 * shade[n];
    // Ciano da paleta (#00f0f9) puxado para o roxo nas sombras.
    const r = Math.round(169 * (1 - s) * 0.6);
    const g = Math.round(85 * (1 - s) * 0.6 + 240 * s);
    const b = Math.round(255 * (1 - s) * 0.6 + 249 * s);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(screen[n * 6], screen[n * 6 + 1]);
    ctx.lineTo(screen[n * 6 + 2], screen[n * 6 + 3]);
    ctx.lineTo(screen[n * 6 + 4], screen[n * 6 + 5]);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}
