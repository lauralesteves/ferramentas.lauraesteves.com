import { useEffect, useId, useState } from 'react';
import {
  CopyButton,
  FileDrop,
  Panel,
  Segmented,
  Stat,
  StatGrid,
} from '../../../components/ui';
import { downloadText } from '../../../lib/download';
import { formatBytes, formatNumber } from '../../../lib/format';
import { decodeImage } from '../_shared/img-canvas';
import { baseName } from '../_shared/img-core';
import { checkerStyle, dims, ErrorNote } from '../_shared/img-ui';
import {
  altFromName,
  buildSnippets,
  overheadPercent,
  type Snippets,
  svgToDataUri,
} from './base64';

interface Loaded {
  file: File;
  base64Uri: string;
  svgText: string | null;
  width?: number;
  height?: number;
}

type Encoding = 'base64' | 'url';

const readAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

const BIG = 1024 * 1024;

const OUTPUTS: { key: keyof Snippets; label: string; hint?: string }[] = [
  {
    key: 'dataUri',
    label: 'Data URI',
    hint: 'Use em src, url() ou qualquer lugar que aceite URL.',
  },
  { key: 'base64', label: 'Só o Base64', hint: 'Sem o prefixo data:…;base64,' },
  { key: 'css', label: 'CSS (background-image)' },
  { key: 'html', label: 'HTML (<img>)' },
  { key: 'markdown', label: 'Markdown' },
];

export default function ImagemParaBase64() {
  const id = useId();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [error, setError] = useState('');
  const [encoding, setEncoding] = useState<Encoding>('base64');
  const [alt, setAlt] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');

  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  const open = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setError('');
    try {
      const isSvg = file.type === 'image/svg+xml' || /\.svg$/i.test(file.name);
      const [base64Uri, svgText] = await Promise.all([
        readAsDataUrl(file),
        isSvg ? file.text() : Promise.resolve(null),
      ]);
      let size: { width?: number; height?: number } = {};
      try {
        const image = await decodeImage(file);
        size = { width: image.width, height: image.height };
        image.close();
      } catch {
        // sem dimensões: o arquivo ainda vira Base64
      }
      setLoaded({ file, base64Uri, svgText, ...size });
      setPreviewUrl(URL.createObjectURL(file));
      setAlt(altFromName(file.name));
      setEncoding('base64');
    } catch {
      setError('Não foi possível ler este arquivo.');
    }
  };

  const dataUri =
    loaded && encoding === 'url' && loaded.svgText !== null
      ? svgToDataUri(loaded.svgText)
      : (loaded?.base64Uri ?? '');
  const snippets = loaded
    ? buildSnippets(dataUri, {
        alt,
        width: loaded.width,
        height: loaded.height,
      })
    : null;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
      <div className="flex flex-col gap-4">
        <Panel title="Imagem">
          <div className="flex flex-col gap-4">
            <FileDrop
              accept="image/*,.svg"
              onFiles={open}
              label={loaded ? 'Trocar imagem' : 'Solte a imagem aqui'}
              hint="PNG, JPG, WebP, GIF, SVG, ICO… O arquivo não sai do seu navegador."
            />
            {error && <ErrorNote>{error}</ErrorNote>}
            {loaded && (
              <>
                <div
                  className="flex h-48 items-center justify-center overflow-hidden rounded-xl border border-line"
                  style={checkerStyle}
                >
                  <img
                    src={previewUrl}
                    alt={alt || loaded.file.name}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
                <p className="break-all text-sm text-muted">
                  {loaded.file.name} · {loaded.file.type || 'tipo desconhecido'}
                  {loaded.width && loaded.height
                    ? ` · ${dims(loaded.width, loaded.height)}`
                    : ''}
                </p>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor={`${id}-alt`}
                    className="text-sm font-medium text-text"
                  >
                    Texto alternativo (alt)
                  </label>
                  <input
                    id={`${id}-alt`}
                    className="input"
                    value={alt}
                    onChange={(e) => setAlt(e.target.value)}
                  />
                </div>
                {loaded.svgText !== null && (
                  <div className="flex flex-col gap-1.5">
                    <span
                      aria-hidden="true"
                      className="text-sm font-medium text-text"
                    >
                      Codificação do SVG
                    </span>
                    <Segmented
                      label="Codificação do SVG"
                      value={encoding}
                      onChange={setEncoding}
                      options={[
                        { value: 'base64', label: 'Base64' },
                        { value: 'url', label: 'URL (menor)' },
                      ]}
                    />
                    <p className="text-xs text-muted">
                      Para SVG, a codificação em URL costuma gerar um texto
                      menor e funciona em CSS e HTML.
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        </Panel>
      </div>

      <div className="flex min-w-0 flex-col gap-4">
        {loaded && snippets ? (
          <>
            <Panel title="Tamanho">
              <div aria-live="polite">
                <StatGrid>
                  <Stat label="Arquivo" value={formatBytes(loaded.file.size)} />
                  <Stat
                    label="Data URI"
                    value={formatBytes(dataUri.length)}
                    hint={`${formatNumber(dataUri.length, 0)} caracteres`}
                    highlight
                  />
                  <Stat
                    label="Acréscimo"
                    value={`${formatNumber(overheadPercent(loaded.file.size, dataUri.length), 1)}%`}
                    hint="Base64 cresce cerca de 33%."
                  />
                </StatGrid>
              </div>
              {dataUri.length > BIG && (
                <p className="mt-3 text-sm text-amber">
                  Texto grande: embutir imagens com mais de algumas dezenas de
                  KB deixa o HTML/CSS pesado e sem cache. Prefira um arquivo
                  separado.
                </p>
              )}
            </Panel>
            {OUTPUTS.filter(
              (o) => !(o.key === 'base64' && snippets.base64 === ''),
            ).map((o) => (
              <Panel
                key={o.key}
                title={o.label}
                actions={
                  <>
                    <CopyButton value={snippets[o.key]} />
                    {o.key === 'dataUri' && (
                      <button
                        type="button"
                        className="btn btn-ghost !min-h-9 !px-3 text-sm"
                        onClick={() =>
                          downloadText(
                            snippets.dataUri,
                            `${baseName(loaded.file.name)}-base64.txt`,
                          )
                        }
                      >
                        Baixar .txt
                      </button>
                    )}
                  </>
                }
              >
                <textarea
                  aria-label={o.label}
                  readOnly
                  spellCheck={false}
                  value={snippets[o.key]}
                  onFocus={(e) => e.currentTarget.select()}
                  className="input !min-h-24 h-28 break-all font-mono text-xs"
                />
                {o.hint && <p className="mt-1 text-xs text-muted">{o.hint}</p>}
              </Panel>
            ))}
          </>
        ) : (
          <Panel>
            <p className="text-sm text-muted">
              Escolha uma imagem para gerar o data URI, o CSS e o HTML.
            </p>
          </Panel>
        )}
      </div>
    </div>
  );
}
