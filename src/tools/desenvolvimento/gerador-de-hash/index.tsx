import { useEffect, useId, useState } from 'react';
import {
  CopyButton,
  Field,
  FileDrop,
  Panel,
  Segmented,
} from '../../../components/ui';
import { formatBytes } from '../../../lib/format';
import { Check, Notice } from '../_shared/a-ui';
import {
  ALGORITHMS,
  type Algorithm,
  type Encoding,
  encodeHash,
  hashAll,
} from './lib';

type Source = 'texto' | 'arquivo';
const MAX_FILE = 512 * 1024 * 1024;

export default function GeradorDeHash() {
  const id = useId();
  const [source, setSource] = useState<Source>('texto');
  const [text, setText] = useState('Olá, mundo!');
  const [file, setFile] = useState<{ name: string; bytes: Uint8Array } | null>(
    null,
  );
  const [useKey, setUseKey] = useState(false);
  const [key, setKey] = useState('');
  const [encoding, setEncoding] = useState<Encoding>('hex');
  const [expected, setExpected] = useState('');
  const [hashes, setHashes] = useState<Record<Algorithm, Uint8Array> | null>(
    null,
  );
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const data =
      source === 'texto' ? new TextEncoder().encode(text) : file?.bytes;
    if (!data) {
      setHashes(null);
      return;
    }
    setBusy(true);
    hashAll(data, useKey ? new TextEncoder().encode(key) : null)
      .then((h) => {
        if (!cancelled) {
          setHashes(h);
          setError('');
        }
      })
      .catch(() => {
        if (!cancelled)
          setError(
            'Seu navegador não liberou o WebCrypto (ele exige HTTPS). O MD5 continua funcionando.',
          );
      })
      .finally(() => {
        if (!cancelled) setBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [source, text, file, useKey, key]);

  const readFile = async (files: File[]) => {
    const f = files[0];
    if (f.size > MAX_FILE) {
      setError(`Arquivo grande demais (limite de ${formatBytes(MAX_FILE)}).`);
      return;
    }
    setFile({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) });
  };

  const target = expected.trim().toLowerCase();

  return (
    <div className="grid gap-4 lg:grid-cols-[2fr_3fr]">
      <Panel title="Entrada">
        <div className="flex flex-col gap-4">
          <Segmented
            label="Origem dos dados"
            value={source}
            options={[
              { value: 'texto', label: 'Texto' },
              { value: 'arquivo', label: 'Arquivo' },
            ]}
            onChange={setSource}
          />
          {source === 'texto' ? (
            <Field label="Texto (codificado em UTF-8)" htmlFor={`${id}-txt`}>
              <textarea
                id={`${id}-txt`}
                className="input min-h-40 font-mono text-sm"
                spellCheck={false}
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </Field>
          ) : (
            <div className="flex flex-col gap-2">
              <FileDrop
                onFiles={readFile}
                hint="O arquivo é lido só no seu navegador."
              />
              {file && (
                <p className="text-sm text-muted">
                  <strong className="text-text">{file.name}</strong> (
                  {formatBytes(file.bytes.length)})
                </p>
              )}
            </div>
          )}
          <Check
            label="Usar chave secreta (HMAC)"
            checked={useKey}
            onChange={setUseKey}
          />
          {useKey && (
            <Field label="Chave HMAC" htmlFor={`${id}-key`}>
              <input
                id={`${id}-key`}
                className="input font-mono"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                autoComplete="off"
              />
            </Field>
          )}
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">Formato da saída</span>
            <Segmented
              label="Formato da saída"
              value={encoding}
              options={[
                { value: 'hex', label: 'hex' },
                { value: 'HEX', label: 'HEX' },
                { value: 'base64', label: 'Base64' },
              ]}
              onChange={setEncoding}
            />
          </div>
          <Field
            label="Comparar com um hash esperado (opcional)"
            htmlFor={`${id}-exp`}
          >
            <input
              id={`${id}-exp`}
              className="input font-mono text-sm"
              value={expected}
              onChange={(e) => setExpected(e.target.value)}
              placeholder="cole o hash para conferir"
              spellCheck={false}
            />
          </Field>
        </div>
      </Panel>

      <Panel title={useKey ? 'HMAC' : 'Hashes'}>
        <div
          aria-live="polite"
          aria-busy={busy}
          className="flex flex-col gap-3"
        >
          {error && <Notice tone="error">{error}</Notice>}
          {!hashes ? (
            <Notice tone="info">
              {source === 'arquivo'
                ? 'Escolha um arquivo.'
                : 'Digite um texto.'}
            </Notice>
          ) : (
            ALGORITHMS.map((algo) => {
              const value = encodeHash(hashes[algo], encoding);
              const match =
                target &&
                (value.toLowerCase() === target ||
                  encodeHash(hashes[algo], 'base64').toLowerCase() === target);
              return (
                <div
                  key={algo}
                  className={`rounded-xl border bg-bg p-3 ${match ? 'border-green' : 'border-line'}`}
                >
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="text-sm font-bold">
                      {useKey ? `HMAC-${algo}` : algo}
                      {algo === 'MD5' || algo === 'SHA-1' ? (
                        <span className="ml-2 text-xs font-normal text-amber">
                          não use para segurança
                        </span>
                      ) : null}
                      {match ? (
                        <span className="ml-2 text-xs font-normal text-green">
                          ✓ confere
                        </span>
                      ) : null}
                    </span>
                    <CopyButton value={value} />
                  </div>
                  <code className="block break-all font-mono text-sm text-cyan">
                    {value}
                  </code>
                </div>
              );
            })
          )}
          {hashes && target && (
            <p className="text-sm">
              {ALGORITHMS.some(
                (a) =>
                  encodeHash(hashes[a], 'hex') === target ||
                  encodeHash(hashes[a], 'base64').toLowerCase() === target,
              ) ? (
                <span className="text-green">O hash esperado confere.</span>
              ) : (
                <span className="text-danger">
                  Nenhum hash confere com o esperado.
                </span>
              )}
            </p>
          )}
        </div>
      </Panel>
    </div>
  );
}
