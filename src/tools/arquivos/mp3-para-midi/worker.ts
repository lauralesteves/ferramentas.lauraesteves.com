import { downsample } from './pitch';
import { analyzeFrames, type Frame } from './segment';

export interface WorkerRequest {
  samples: Float32Array;
  sampleRate: number;
  yinThreshold: number;
  silenceRms: number;
}

export type WorkerResponse =
  | { type: 'progress'; value: number }
  | { type: 'done'; frames: Frame[]; hopSeconds: number }
  | { type: 'error'; message: string };

const ctx = self as unknown as {
  postMessage: (message: WorkerResponse) => void;
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null;
};

ctx.onmessage = (event: MessageEvent<WorkerRequest>) => {
  try {
    const { samples, sampleRate, yinThreshold, silenceRms } = event.data;
    const reduced = downsample(samples, sampleRate, 22050);
    const hop = Math.max(64, Math.round(reduced.sampleRate * 0.01));
    const frames = analyzeFrames(reduced.data, reduced.sampleRate, {
      frameSize: 1024,
      minFreq: 65,
      maxFreq: 1760,
      hop,
      yinThreshold,
      silenceRms,
      onProgress: (value) => ctx.postMessage({ type: 'progress', value }),
    });
    ctx.postMessage({
      type: 'done',
      frames,
      hopSeconds: hop / reduced.sampleRate,
    } satisfies WorkerResponse);
  } catch (error) {
    ctx.postMessage({
      type: 'error',
      message: error instanceof Error ? error.message : String(error),
    } satisfies WorkerResponse);
  }
};
