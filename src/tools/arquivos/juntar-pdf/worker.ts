import { type MergeSource, mergePdfs } from './lib';

export type MergeRequest = { sources: MergeSource[] };
export type MergeResponse =
  | { type: 'progress'; done: number; total: number }
  | { type: 'done'; bytes: Uint8Array }
  | { type: 'error'; message: string; encrypted: boolean };

const ctx = self as unknown as {
  onmessage: ((event: MessageEvent<MergeRequest>) => void) | null;
  postMessage: (message: MergeResponse, transfer?: Transferable[]) => void;
};

ctx.onmessage = async (event: MessageEvent<MergeRequest>) => {
  try {
    const bytes = await mergePdfs(event.data.sources, (done, total) => {
      ctx.postMessage({
        type: 'progress',
        done,
        total,
      } satisfies MergeResponse);
    });
    ctx.postMessage({ type: 'done', bytes } satisfies MergeResponse, [
      bytes.buffer as ArrayBuffer,
    ]);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    ctx.postMessage({
      type: 'error',
      message,
      encrypted: /encrypt/i.test(message),
    } satisfies MergeResponse);
  }
};
