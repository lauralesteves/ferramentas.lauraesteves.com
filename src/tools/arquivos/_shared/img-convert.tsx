/** Conversor simples de formato em lote (JPG → PNG, PNG → JPG, WebP → JPG). */
import { useState } from 'react';
import { type BatchSource, ImgBatchTool } from './img-batch';
import { renderImage } from './img-canvas';
import { MIME_EXT, type OutputMime, replaceExtension } from './img-core';
import { ColorField, QualityField } from './img-ui';

export function ImgConvertTool({
  accept,
  target,
  expected,
  expectedLabel,
  zipName,
}: {
  accept: string;
  target: OutputMime;
  /** Tipos MIME esperados na entrada (os outros recebem um aviso). */
  expected: string[];
  expectedLabel: string;
  zipName: string;
}) {
  const [quality, setQuality] = useState(92);
  const [background, setBackground] = useState('#ffffff');
  const isJpg = target === 'image/jpeg';
  const settingsKey = isJpg ? JSON.stringify({ quality, background }) : 'png';

  const process = async ({ file, image }: BatchSource) => {
    const blob = await renderImage(image, {
      width: image.width,
      height: image.height,
      type: target,
      quality: isJpg ? quality / 100 : undefined,
      background: isJpg ? background : null,
    });
    return {
      blob,
      width: image.width,
      height: image.height,
      name: replaceExtension(file.name, MIME_EXT[target]),
    };
  };

  return (
    <ImgBatchTool
      accept={accept}
      zipName={zipName}
      settingsKey={settingsKey}
      process={process}
      showSavings
      dropHint={`Ou clique para escolher arquivos ${expectedLabel}. Pode mandar vários.`}
      typeWarning={(file) =>
        file.type && !expected.includes(file.type)
          ? `Este arquivo não é ${expectedLabel}, mas será convertido mesmo assim.`
          : null
      }
      settings={() =>
        isJpg ? (
          <>
            <QualityField value={quality} onChange={setQuality} />
            <ColorField
              label="Cor de fundo"
              value={background}
              onChange={setBackground}
              hint="JPG não tem transparência: as áreas transparentes ganham essa cor."
            />
          </>
        ) : (
          <p className="text-sm text-muted">
            PNG é sem perdas: a imagem sai idêntica, pixel a pixel. O arquivo
            costuma ficar maior que o JPG original, e isso é normal. Use PNG
            quando precisar editar sem perder mais qualidade.
          </p>
        )
      }
    />
  );
}
