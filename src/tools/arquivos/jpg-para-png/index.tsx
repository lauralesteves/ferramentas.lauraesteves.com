import { ImgConvertTool } from '../_shared/img-convert';

export default function JpgParaPng() {
  return (
    <ImgConvertTool
      accept="image/jpeg,.jpg,.jpeg,.jfif"
      target="image/png"
      expected={['image/jpeg']}
      expectedLabel="JPG"
      zipName="imagens-png.zip"
    />
  );
}
