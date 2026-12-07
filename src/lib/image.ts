/**
 * 업로드 이미지를 JPEG data URL로 줄인다.
 * 영수증은 세로로 긴 데다 글자가 작아서, 긴 변만 1280px로 자르면(예전 방식) 폰 캡처(1179×2556)가
 * 590px 폭까지 줄어 한글 한 글자가 10px 남짓이 된다 — 비전 모델이 글자를 못 읽고 그럴듯한 재료를 지어냈다.
 * 긴 변 2048px·총 300만 화소까지 허용해 글자 크기를 확보한다(JPEG라 전송량은 1MB 안팎).
 */
export async function fileToCompressedDataUrl(
  file: File,
  maxLongSide = 2048,
  maxPixels = 3_000_000,
  quality = 0.85,
): Promise<string> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    const { width, height } = bitmap;
    const scale = Math.min(1, maxLongSide / Math.max(width, height), Math.sqrt(maxPixels / (width * height)));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('이미지 처리를 지원하지 않는 브라우저예요.');
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    bitmap.close();
  }
}
