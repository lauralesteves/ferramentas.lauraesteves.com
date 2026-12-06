import { useId, useMemo, useState } from 'react';
import {
  CopyButton,
  Field,
  FileDrop,
  Panel,
  Segmented,
} from '../../../components/ui';
import { downloadBlob } from '../../../lib/download';
import { formatBytes } from '../../../lib/format';
import {
  base64ToBytes,
  bytesToBase64,
  decodeToText,
  encodeText,
} from '../_shared/a-base64';
import { Check, Notice } from '../_shared/a-ui';

type Mode = 'encode' | 'decode';

interface FileResult {
  name: string;
  size: number;
  type: string;
  base64: string;
}

export default function Base64() {
  const id = useId();
  const [mode, setMode] = useState<Mode>('encode');
  const [input, setInput] = useState(
    'Olá, mundo! Acentos e emojis funcionam: ✓',
  );
  const [urlSafe, setUrlSafe] = useState(false);
  const [file, setFile] = useState<FileResult | null>(null);
  const [dataUrl, setDataUrl] = useState(false);

  const result = useMemo(() => {
    if (!input) return { output: '' };
    try {
      if (mode === 'encode') return { output: encodeText(input, urlSafe) };
      const text = decodeToText(input);
      if (text === null)
        return {
          output: '',
          binary: base64ToBytes(input),
        };
      return { output: text };
    } catch (error) {
      return { output: '', error: (error as Error).message };
    }
  }, [input, mode, urlSafe]);

  const swap = () => {
    setMode(mode === 'encode' ? 'decode' : 'encode');
    setInput(result.output);
  };

  const readFile = async (files: File[]) => {
    const f = files[0];
    const bytes = new Uint8Array(await f.arrayBuffer());
    setFile({
      name: f.name,
      size: f.size,
      type: f.type || 'application/octet-stream',
      base64: bytesToBase64(bytes),
    });
  };

  const fileOutput = file
    ? dataUrl
      ? `data:${file.type};base64,${file.base64}`
      : file.base64
    : '';

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented
          label="Operação"
          value={mode}
          options={[
            { value: 'encode', label: 'Codificar' },
            { value: 'decode', label: 'Decodificar' },
          ]}
          onChange={setMode}
        />
        {mode === 'encode' && (
          <Check
            label="URL-safe (- e _ no lugar de + e /, sem =)"
            checked={urlSafe}
            onChange={setUrlSafe}
          />
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title={mode === 'encode' ? 'Texto' : 'Base64'}>
          <Field
            label={
              mode === 'encode'
                ? 'Texto para codificar (UTF-8)'
                : 'Base64 para decodificar (padrão ou URL-safe)'
            }
            htmlFor={`${id}-in`}
          >
            <textarea
              id={`${id}-in`}
              className="input min-h-64 font-mono text-sm"
              spellCheck={false}
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
          </Field>
        </Panel>
        <Panel
          title={mode === 'encode' ? 'Base64' : 'Texto'}
          actions={
            <>
              <CopyButton value={result.output} />
              <button
                type="button"
                className="btn btn-ghost !min-h-9 !px-3 text-sm"
                onClick={swap}
                disabled={!result.output}
              >
                Inverter
              </button>
            </>
          }
        >
          <div aria-live="polite" className="flex flex-col gap-3">
            {result.error && (
              <Notice tone="error" title="Base64 inválido">
                {result.error}
              </Notice>
            )}
            {result.binary && (
              <Notice tone="warn" title="O conteúdo não é texto">
                Os {formatBytes(result.binary.length)} decodificados não são
                UTF-8 válido (provavelmente é um arquivo).{' '}
                <button
                  type="button"
                  className="link cursor-pointer"
                  onClick={() =>
                    downloadBlob(
                      new Blob([result.binary as Uint8Array<ArrayBuffer>]),
                      'decodificado.bin',
                    )
                  }
                >
                  Baixar como arquivo
                </button>
              </Notice>
            )}
            <label htmlFor={`${id}-out`} className="sr-only">
              Resultado
            </label>
            <textarea
              id={`${id}-out`}
              className="input min-h-64 font-mono text-sm"
              readOnly
              spellCheck={false}
              value={result.output}
            />
          </div>
        </Panel>
      </div>

      <Panel title="Arquivo para Base64">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="flex flex-col gap-3">
            <FileDrop
              onFiles={readFile}
              hint="Imagens, PDFs, qualquer arquivo. Ele é lido só no seu navegador."
            />
            {file && (
              <p className="text-sm text-muted" aria-live="polite">
                <strong className="text-text">{file.name}</strong> (
                {formatBytes(file.size)}, {file.type}) virou{' '}
                {formatBytes(fileOutput.length)} de texto.
              </p>
            )}
            <Check
              label="Gerar como data URL (data:tipo;base64,…)"
              checked={dataUrl}
              onChange={setDataUrl}
            />
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label htmlFor={`${id}-file`} className="text-sm font-medium">
                Base64 do arquivo
              </label>
              <CopyButton value={fileOutput} />
            </div>
            <textarea
              id={`${id}-file`}
              className="input min-h-40 font-mono text-xs"
              readOnly
              value={fileOutput}
            />
          </div>
        </div>
      </Panel>
    </div>
  );
}
