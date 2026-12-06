/** Leitura de arquivos STL (ASCII e binário) e posicionamento na mesa. */

export interface Mesh {
  /** 9 números por triângulo: x1 y1 z1 x2 y2 z2 x3 y3 z3 (em mm). */
  positions: Float32Array;
  triangleCount: number;
  format: 'ascii' | 'binary';
  name: string;
}

export interface Bounds {
  min: [number, number, number];
  max: [number, number, number];
}

const decoder = new TextDecoder();

/**
 * Decide se o buffer é STL binário. Muitos exportadores escrevem "solid" no
 * cabeçalho do binário, então o critério principal é o tamanho bater com a
 * contagem de triângulos (84 + n × 50 bytes).
 */
export function isBinaryStl(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength >= 84) {
    const count = new DataView(buffer).getUint32(80, true);
    if (84 + count * 50 === buffer.byteLength) return true;
  }
  const head = decoder.decode(
    new Uint8Array(buffer, 0, Math.min(buffer.byteLength, 1024)),
  );
  if (/^\s*solid/i.test(head) && /facet|endsolid/i.test(head)) return false;
  if (/^\s*solid/i.test(head)) return false;
  return buffer.byteLength >= 84;
}

export function parseStl(buffer: ArrayBuffer): Mesh {
  if (buffer.byteLength < 15) {
    throw new Error('Arquivo vazio ou pequeno demais para ser um STL.');
  }
  const mesh = isBinaryStl(buffer)
    ? parseBinaryStl(buffer)
    : parseAsciiStl(decoder.decode(buffer));
  if (mesh.triangleCount === 0) {
    throw new Error('Nenhum triângulo encontrado no arquivo.');
  }
  return mesh;
}

export function parseBinaryStl(buffer: ArrayBuffer): Mesh {
  if (buffer.byteLength < 84) {
    throw new Error('STL binário incompleto (cabeçalho menor que 84 bytes).');
  }
  const view = new DataView(buffer);
  const declared = view.getUint32(80, true);
  const available = Math.floor((buffer.byteLength - 84) / 50);
  const count = Math.min(declared, available);
  const positions = new Float32Array(count * 9);
  for (let i = 0; i < count; i++) {
    const offset = 84 + i * 50 + 12; // pula a normal
    for (let j = 0; j < 9; j++) {
      positions[i * 9 + j] = view.getFloat32(offset + j * 4, true);
    }
  }
  const header = decoder
    .decode(new Uint8Array(buffer, 0, 80))
    .replace(/\0/g, '')
    .replace(/^solid\s*/i, '')
    .trim();
  return finalize(dropInvalid(positions), 'binary', header);
}

export function parseAsciiStl(text: string): Mesh {
  const name = /^\s*solid[ \t]*([^\r\n]*)/i.exec(text)?.[1]?.trim() ?? '';
  const values: number[] = [];
  const re =
    /vertex\s+([-+\d.eE]+|nan|inf)\s+([-+\d.eE]+|nan|inf)\s+([-+\d.eE]+|nan|inf)/gi;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    values.push(Number(m[1]), Number(m[2]), Number(m[3]));
  }
  const usable = values.length - (values.length % 9);
  return finalize(
    dropInvalid(Float32Array.from(values.slice(0, usable))),
    'ascii',
    name,
  );
}

function finalize(
  positions: Float32Array,
  format: Mesh['format'],
  name: string,
): Mesh {
  return { positions, triangleCount: positions.length / 9, format, name };
}

/** Remove triângulos com NaN/Infinity. */
function dropInvalid(positions: Float32Array): Float32Array {
  let valid = true;
  for (let i = 0; i < positions.length; i++) {
    if (!Number.isFinite(positions[i])) {
      valid = false;
      break;
    }
  }
  if (valid) return positions;
  const out: number[] = [];
  for (let t = 0; t < positions.length; t += 9) {
    let ok = true;
    for (let j = 0; j < 9; j++) {
      if (!Number.isFinite(positions[t + j])) ok = false;
    }
    if (ok) for (let j = 0; j < 9; j++) out.push(positions[t + j]);
  }
  return Float32Array.from(out);
}

export function computeBounds(positions: Float32Array): Bounds {
  const min: [number, number, number] = [
    Number.POSITIVE_INFINITY,
    Number.POSITIVE_INFINITY,
    Number.POSITIVE_INFINITY,
  ];
  const max: [number, number, number] = [
    Number.NEGATIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
  ];
  for (let i = 0; i < positions.length; i += 3) {
    for (let a = 0; a < 3; a++) {
      const v = positions[i + a];
      if (v < min[a]) min[a] = v;
      if (v > max[a]) max[a] = v;
    }
  }
  return { min, max };
}

/**
 * Aplica a escala (1 = 100%), centraliza o modelo na mesa e encosta a base
 * em Z = 0. Retorna uma cópia.
 */
export function placeOnBed(
  positions: Float32Array,
  scale: number,
  bedX: number,
  bedY: number,
): Float32Array {
  const { min, max } = computeBounds(positions);
  const cx = (min[0] + max[0]) / 2;
  const cy = (min[1] + max[1]) / 2;
  const out = new Float32Array(positions.length);
  for (let i = 0; i < positions.length; i += 3) {
    out[i] = (positions[i] - cx) * scale + bedX / 2;
    out[i + 1] = (positions[i + 1] - cy) * scale + bedY / 2;
    out[i + 2] = (positions[i + 2] - min[2]) * scale;
  }
  return out;
}
