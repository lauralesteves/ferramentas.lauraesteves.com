import { type SplitPart, splitPdf, zipParts } from './lib';

export type SplitRequest = {
  bytes: ArrayBuffer;
  groups: number[][];
  baseName: string;
};
export type SplitResponse =
  | { type: 'progress'; done: number; total: number }
  | { type: 'done'; parts: SplitPart[]; zip: Uint8Array | null }
  | { type: 'error'; message: string; encrypted: boolean };

const ctx = self as unknown as {
  onmessage: ((event: MessageEvent<SplitRequest>) => void) | null;
  postMessage: (message: SplitResponse, transfer?: Transferable[]) => void;
};

ctx.onmessage = async (event: MessageEvent<SplitRequest>) => {
  const { bytes, groups, baseName } = event.data;
  try {
    const parts = await splitPdf(bytes, groups, baseName, (done, total) =>
      ctx.postMessage({ type: 'progress', done, total }),
    );
    const zip = parts.length > 1 ? zipParts(parts) : null;
    ctx.postMessage({ type: 'done', parts, zip });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    ctx.postMessage({
      type: 'error',
      message,
      encrypted: /encrypt/i.test(message),
    });
  }
};
