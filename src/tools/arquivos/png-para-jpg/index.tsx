import { ImgConvertTool } from '../_shared/img-convert';

export default function PngParaJpg() {
  return (
    <ImgConvertTool
      accept="image/png,.png"
      target="image/jpeg"
      expected={['image/png']}
      expectedLabel="PNG"
      zipName="imagens-jpg.zip"
    />
  );
}
