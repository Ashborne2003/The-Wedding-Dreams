export const MAX_IMAGE_UPLOAD_BYTES = 10 * 1024 * 1024; // 10MB

export function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export interface OptimizeImageOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  preserveTransparency?: boolean;
  maxOutputChars?: number;
}

/**
 * Resizes and compresses local image uploads (up to 10MB) on an offscreen HTML5 Canvas
 * so high-resolution photos and logos persist cleanly inside localStorage without quota crashes.
 */
export async function optimizeUploadedImage(
  file: File,
  options: OptimizeImageOptions = {}
): Promise<{ dataUrl: string; outputBytes: number }> {
  const {
    maxWidth = 1100,
    maxHeight = 820,
    quality = 0.8,
    preserveTransparency = false,
    maxOutputChars = 260 * 1024,
  } = options;

  if (!file.type.startsWith('image/')) {
    throw new Error('Please upload a PNG, JPG, WebP, or SVG image file.');
  }
  if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
    throw new Error('Image must be 10 MB or smaller.');
  }

  // Keep lightweight SVGs crisp directly
  if (file.type === 'image/svg+xml' && file.size <= 300 * 1024) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          resolve({
            dataUrl: reader.result,
            outputBytes: reader.result.length,
          });
        } else {
          reject(new Error('Could not read SVG file.'));
        }
      };
      reader.onerror = () => reject(new Error('Failed to read SVG file.'));
      reader.readAsDataURL(file);
    });
  }

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();

    img.onload = () => {
      try {
        const naturalW = img.naturalWidth || maxWidth;
        const naturalH = img.naturalHeight || maxHeight;

        const renderToDataUrl = (wLimit: number, hLimit: number, q: number) => {
          const scale = Math.min(1, wLimit / naturalW, hLimit / naturalH);
          const targetW = Math.max(1, Math.round(naturalW * scale));
          const targetH = Math.max(1, Math.round(naturalH * scale));

          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('Canvas 2D context unavailable.');

          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.clearRect(0, 0, targetW, targetH);

          if (!preserveTransparency) {
            ctx.fillStyle = '#F3EBE0';
            ctx.fillRect(0, 0, targetW, targetH);
          }

          ctx.drawImage(img, 0, 0, targetW, targetH);

          if (
            !preserveTransparency &&
            (file.type === 'image/jpeg' || file.type === 'image/jpg')
          ) {
            return canvas.toDataURL('image/jpeg', q);
          }

          const webpUrl = canvas.toDataURL('image/webp', q);
          if (webpUrl.startsWith('data:image/webp')) {
            return webpUrl;
          }

          return preserveTransparency
            ? canvas.toDataURL('image/png')
            : canvas.toDataURL('image/jpeg', q);
        };

        let dataUrl = renderToDataUrl(maxWidth, maxHeight, quality);

        if (dataUrl.length > maxOutputChars) {
          dataUrl = renderToDataUrl(
            Math.round(maxWidth * 0.72),
            Math.round(maxHeight * 0.72),
            Math.max(0.62, quality - 0.12)
          );
        }

        if (dataUrl.length > maxOutputChars) {
          dataUrl = renderToDataUrl(
            Math.round(maxWidth * 0.52),
            Math.round(maxHeight * 0.52),
            0.6
          );
        }

        const approxBytes = Math.round((dataUrl.length * 3) / 4);
        URL.revokeObjectURL(objectUrl);
        resolve({ dataUrl, outputBytes: approxBytes });
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not decode this image file.'));
    };

    img.src = objectUrl;
  });
}
