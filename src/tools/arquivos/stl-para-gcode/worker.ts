/** Web Worker: fatia fora da thread principal para não travar a tela. */

import { runPipeline } from './pipeline';
import type { ResolvedSettings } from './settings';

export interface WorkerRequest {
  positions: Float32Array;
  settings: ResolvedSettings;
  name: string;
}

export type WorkerResponse =
  | { type: 'progress'; value: number }
  | ({ type: 'done' } & ReturnType<typeof runPipeline>)
  | { type: 'error'; message: string };

const ctx = self as unknown as {
  postMessage(message: WorkerResponse): void;
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null;
};

ctx.onmessage = (event) => {
  const { positions, settings, name } = event.data;
  try {
    let last = 0;
    const result = runPipeline(positions, settings, name, (value) => {
      if (value - last >= 0.02 || value === 1) {
        last = value;
        ctx.postMessage({ type: 'progress', value });
      }
    });
    ctx.postMessage({ type: 'done', ...result });
  } catch (error) {
    ctx.postMessage({
      type: 'error',
      message:
        error instanceof Error ? error.message : 'Falha ao fatiar o modelo.',
    });
  }
};
