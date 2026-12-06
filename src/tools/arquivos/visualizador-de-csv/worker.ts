import {
  buildTable,
  type Delimiter,
  decodeText,
  detectDecimalComma,
  detectDelimiter,
  detectHeader,
  parseCsv,
  type Table,
} from './lib';

export type ParseRequest = {
  bytes: ArrayBuffer;
  encoding: 'auto' | 'utf-8' | 'windows-1252';
  delimiter: Delimiter | 'auto';
  header: 'auto' | 'sim' | 'nao';
  decimal: 'auto' | 'virgula' | 'ponto';
};

export type ParseResponse =
  | {
      type: 'done';
      table: Table;
      encoding: 'utf-8' | 'windows-1252';
      delimiter: Delimiter;
      hasHeader: boolean;
      decimalComma: boolean;
    }
  | { type: 'error'; message: string };

const ctx = self as unknown as {
  onmessage: ((event: MessageEvent<ParseRequest>) => void) | null;
  postMessage: (message: ParseResponse) => void;
};

ctx.onmessage = (event: MessageEvent<ParseRequest>) => {
  try {
    const req = event.data;
    const { text, encoding } = decodeText(
      new Uint8Array(req.bytes),
      req.encoding,
    );
    const delimiter =
      req.delimiter === 'auto' ? detectDelimiter(text) : req.delimiter;
    const raw = parseCsv(text, delimiter);
    const decimalComma =
      req.decimal === 'auto'
        ? detectDecimalComma(raw)
        : req.decimal === 'virgula';
    const hasHeader =
      req.header === 'auto'
        ? detectHeader(raw, decimalComma)
        : req.header === 'sim';
    const table = buildTable(raw, hasHeader, decimalComma);
    ctx.postMessage({
      type: 'done',
      table,
      encoding,
      delimiter,
      hasHeader,
      decimalComma,
    });
  } catch (error) {
    ctx.postMessage({
      type: 'error',
      message: error instanceof Error ? error.message : String(error),
    });
  }
};
