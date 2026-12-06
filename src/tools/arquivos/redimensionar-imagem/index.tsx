import { useId, useState } from 'react';
import { Field, Segmented } from '../../../components/ui';
import { parseNumber } from '../../../lib/format';
import type { BatchSource } from '../_shared/img-batch';
import { ImgBatchTool } from '../_shared/img-batch';
import { renderImage } from '../_shared/img-canvas';
import {
  computeResize,
  linkedDimension,
  MIME_EXT,
  mimeForOriginal,
  type ResizeMode,
  supportsQuality,
  validateDims,
  withSuffix,
} from '../_shared/img-core';
import {
  ColorField,
  dims,
  type FormatChoice,
  FormatField,
  QualityField,
} from '../_shared/img-ui';

const PERCENT_PRESETS = [25, 50, 75, 150, 200];

export default function RedimensionarImagem() {
  const id = useId();
  const [mode, setMode] = useState<ResizeMode>('pixels');
  const [width, setWidth] = useState('1280');
  const [height, setHeight] = useState('');
  const [percent, setPercent] = useState('50');
  const [keepRatio, setKeepRatio] = useState(true);
  const [format, setFormat] = useState<FormatChoice>('original');
  const [quality, setQuality] = useState(90);
  const [background, setBackground] = useState('#ffffff');

  const options = {
    mode,
    width: parseNumber(width),
    height: parseNumber(height),
    percent: parseNumber(percent),
    keepRatio,
  };
  const settingsKey = JSON.stringify({
    ...options,
    format,
    quality,
    background,
  });

  const process = async ({ file, image }: BatchSource) => {
    const size = computeResize(image.width, image.height, options);
    const problem = validateDims(size.width, size.height);
    if (problem) throw new Error(problem);
    const type = format === 'original' ? mimeForOriginal(file.type) : format;
    const blob = await renderImage(image, {
      ...size,
      type,
      quality: quality / 100,
      background: type === 'image/jpeg' ? background : null,
    });
    return {
      blob,
      ...size,
      name: withSuffix(
        file.name,
        `-${size.width}x${size.height}`,
        MIME_EXT[type],
      ),
    };
  };

  return (
    <ImgBatchTool
      accept="image/*"
      zipName="imagens-redimensionadas.zip"
      settingsKey={settingsKey}
      process={process}
      showSavings
      settings={(first) => {
        const linked = (changed: 'width' | 'height', value: string) => {
          if (changed === 'width') setWidth(value);
          else setHeight(value);
          if (!keepRatio || !first) return;
          const other = linkedDimension(
            first.width,
            first.height,
            changed,
            parseNumber(value),
          );
          const text = Number.isNaN(other) ? '' : String(other);
          if (changed === 'width') setHeight(text);
          else setWidth(text);
        };
        const preview = first
          ? computeResize(first.width, first.height, options)
          : null;
        const usesQuality =
          format === 'original' ? true : supportsQuality(format);
        return (
          <>
            <Segmented
              label="Medida"
              value={mode}
              onChange={setMode}
              options={[
                { value: 'pixels', label: 'Pixels' },
                { value: 'percent', label: 'Porcentagem' },
              ]}
            />
            {mode === 'pixels' ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Largura (px)" htmlFor={`${id}-w`}>
                    <input
                      id={`${id}-w`}
                      className="input"
                      inputMode="numeric"
                      placeholder="auto"
                      value={width}
                      onChange={(e) => linked('width', e.target.value)}
                    />
                  </Field>
                  <Field label="Altura (px)" htmlFor={`${id}-h`}>
                    <input
                      id={`${id}-h`}
                      className="input"
                      inputMode="numeric"
                      placeholder="auto"
                      value={height}
                      onChange={(e) => linked('height', e.target.value)}
                    />
                  </Field>
                </div>
                <label className="flex items-center gap-2 text-sm text-text">
                  <input
                    type="checkbox"
                    checked={keepRatio}
                    onChange={(e) => setKeepRatio(e.target.checked)}
                  />
                  Manter proporção
                </label>
                <p className="-mt-2 text-xs text-muted">
                  {keepRatio
                    ? 'Com proporção, a imagem cabe dentro da largura e altura informadas. Deixe um campo vazio para calcular sozinho.'
                    : 'Sem proporção, a imagem é esticada para o tamanho exato. Campo vazio mantém o original.'}
                </p>
              </>
            ) : (
              <>
                <Field label="Porcentagem do original (%)" htmlFor={`${id}-p`}>
                  <input
                    id={`${id}-p`}
                    className="input"
                    inputMode="decimal"
                    value={percent}
                    onChange={(e) => setPercent(e.target.value)}
                  />
                </Field>
                <div className="flex flex-wrap gap-2">
                  {PERCENT_PRESETS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      className="btn btn-ghost !min-h-9 !px-3 text-sm"
                      aria-pressed={parseNumber(percent) === p}
                      onClick={() => setPercent(String(p))}
                    >
                      {p}%
                    </button>
                  ))}
                </div>
              </>
            )}
            {preview && (
              <p className="text-sm text-muted" aria-live="polite">
                Primeira imagem: {dims(first?.width ?? 0, first?.height ?? 0)} →{' '}
                <span className="text-cyan">
                  {dims(preview.width, preview.height)}
                </span>
              </p>
            )}
            <FormatField value={format} onChange={setFormat} />
            {usesQuality && (
              <QualityField
                value={quality}
                onChange={setQuality}
                hint="Vale para JPG e WebP. PNG é sempre sem perdas."
              />
            )}
            {(format === 'image/jpeg' || format === 'original') && (
              <ColorField
                label="Fundo para transparência (JPG)"
                value={background}
                onChange={setBackground}
                hint="JPG não guarda transparência: as áreas transparentes ganham essa cor."
              />
            )}
          </>
        );
      }}
    />
  );
}
