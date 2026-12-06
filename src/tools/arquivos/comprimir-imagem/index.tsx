import { useId, useState } from 'react';
import { Field, Segmented } from '../../../components/ui';
import { parseNumber } from '../../../lib/format';
import { type BatchSource, ImgBatchTool } from '../_shared/img-batch';
import { renderImage } from '../_shared/img-canvas';
import { computeResize, MIME_EXT, withSuffix } from '../_shared/img-core';
import { ColorField, QualityField } from '../_shared/img-ui';

type Target = 'image/jpeg' | 'image/webp';

export default function ComprimirImagem() {
  const id = useId();
  const [type, setType] = useState<Target>('image/jpeg');
  const [quality, setQuality] = useState(75);
  const [maxSide, setMaxSide] = useState('');
  const [background, setBackground] = useState('#ffffff');

  const limit = parseNumber(maxSide);
  const settingsKey = JSON.stringify({ type, quality, limit, background });

  const process = async ({ file, image }: BatchSource) => {
    const size =
      limit > 0 && Math.max(image.width, image.height) > limit
        ? computeResize(image.width, image.height, {
            mode: 'pixels',
            width: limit,
            height: limit,
            percent: 100,
            keepRatio: true,
          })
        : { width: image.width, height: image.height };
    const blob = await renderImage(image, {
      ...size,
      type,
      quality: quality / 100,
      background: type === 'image/jpeg' ? background : null,
    });
    return {
      blob,
      ...size,
      name: withSuffix(file.name, '-comprimida', MIME_EXT[type]),
    };
  };

  return (
    <ImgBatchTool
      accept="image/*"
      zipName="imagens-comprimidas.zip"
      settingsKey={settingsKey}
      process={process}
      showSavings
      settings={() => (
        <>
          <div className="flex flex-col gap-1.5">
            <span aria-hidden="true" className="text-sm font-medium text-text">
              Formato
            </span>
            <Segmented
              label="Formato"
              value={type}
              onChange={setType}
              options={[
                { value: 'image/jpeg', label: 'JPG' },
                { value: 'image/webp', label: 'WebP' },
              ]}
            />
          </div>
          <p className="-mt-2 text-xs text-muted">
            {type === 'image/webp'
              ? 'WebP costuma ficar bem menor e mantém transparência.'
              : 'JPG abre em qualquer lugar. Transparência vira a cor de fundo.'}
          </p>
          <QualityField value={quality} onChange={setQuality} />
          <Field
            label="Lado maior no máximo (px)"
            htmlFor={`${id}-max`}
            hint="Opcional. Reduzir as dimensões é o que mais economiza em fotos grandes."
          >
            <input
              id={`${id}-max`}
              className="input"
              inputMode="numeric"
              placeholder="sem limite"
              value={maxSide}
              onChange={(e) => setMaxSide(e.target.value)}
            />
          </Field>
          {type === 'image/jpeg' && (
            <ColorField
              label="Fundo para transparência"
              value={background}
              onChange={setBackground}
            />
          )}
          <p className="text-xs text-muted">
            Se o resultado ficar maior que o original (comum em imagens já
            comprimidas), o tamanho aparece em amarelo: nesse caso fique com o
            arquivo original.
          </p>
        </>
      )}
    />
  );
}
