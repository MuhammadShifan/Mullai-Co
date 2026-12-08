/**
 * Resize and compress an image File in the browser using HTML5 Canvas.
 * Targets max 800px on the longest side and WebP/JPEG quality 0.78.
 */
export async function compressImageFile(
  file,
  { maxDimension = 800, quality = 0.78 } = {}
) {
  if (!file || !file.type?.startsWith('image/') || file.type === 'image/svg+xml') {
    return file;
  }

  try {
    const img = await new Promise((resolve, reject) => {
      const objectUrl = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(image);
      };
      image.onerror = (err) => {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      };
      image.src = objectUrl;
    });

    const origWidth = img.naturalWidth || img.width;
    const origHeight = img.naturalHeight || img.height;
    if (!origWidth || !origHeight) return file;

    const scale = Math.min(1, maxDimension / Math.max(origWidth, origHeight));
    const targetWidth = Math.max(1, Math.round(origWidth * scale));
    const targetHeight = Math.max(1, Math.round(origHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const toBlob = (mimeType) =>
      new Promise((resolve) => canvas.toBlob(resolve, mimeType, quality));

    let blob = await toBlob('image/webp');
    let ext = 'webp';
    let mime = 'image/webp';

    if (!blob || blob.type !== 'image/webp') {
      blob = await toBlob('image/jpeg');
      ext = 'jpg';
      mime = 'image/jpeg';
    }

    if (!blob || (blob.size >= file.size && scale === 1)) {
      return file;
    }

    const baseName = (file.name || 'upload').replace(/\.[^.]+$/, '');
    return new File([blob], `${baseName}.${ext}`, {
      type: mime,
      lastModified: Date.now(),
    });
  } catch {
    return file;
  }
}

