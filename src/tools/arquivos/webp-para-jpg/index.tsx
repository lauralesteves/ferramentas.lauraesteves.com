import { ImgConvertTool } from '../_shared/img-convert';

export default function WebpParaJpg() {
  return (
    <ImgConvertTool
      accept="image/webp,.webp"
      target="image/jpeg"
      expected={['image/webp']}
      expectedLabel="WebP"
      zipName="imagens-jpg.zip"
    />
  );
}
