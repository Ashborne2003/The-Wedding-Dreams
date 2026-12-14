const DEFAULT_MAX_WIDTH = 1920;
const DEFAULT_TARGET_BYTES = 350 * 1024; // 350 KB

function canvasToWebPBlob(
  canvas: HTMLCanvasElement,
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('WebP encoding unavailable in this browser.'));
        }
      },
      'image/webp',
      quality
    );
  });
}

/**
 * Compresses raster images (JPG, PNG, WebP) client-side to WebP format,
 * max 1920px width, targeting <= 350 KB.
 * Skips SVGs, PDFs, and non-image files cleanly.
 */
export async function compressImageToWebP(
  file: File,
  options?: {
    maxWidth?: number;
    targetBytes?: number;
    preserveTransparency?: boolean;
  }
): Promise<File> {
  const lower = file.name.trim().toLowerCase();

  // Skip SVGs, PDFs, videos, or non-image files
  if (
    !file.type.startsWith('image/') ||
    file.type === 'image/svg+xml' ||
    lower.endsWith('.svg') ||
    lower.endsWith('.pdf')
  ) {
    return file;
  }

  const maxWidth = options?.maxWidth ?? DEFAULT_MAX_WIDTH;
  const targetBytes = options?.targetBytes ?? DEFAULT_TARGET_BYTES;
  const preserveTransparency = options?.preserveTransparency ?? false;

  // If already a small WebP under targetBytes, return as-is
  if (file.type === 'image/webp' && file.size <= targetBytes) {
    return file;
  }

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return file;
  }

  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new window.Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image for compression.'));
      el.src = objectUrl;
    });

    const natW = img.naturalWidth || maxWidth;
    const natH = img.naturalHeight || maxWidth;
    let widthLimit = Math.min(maxWidth, natW);
    let bestBlob: Blob | null = null;

    // Try progressive quality and dimension steps until <= targetBytes
    for (let dimPass = 0; dimPass < 3; dimPass += 1) {
      const scale = Math.min(1, widthLimit / natW);
      const targetW = Math.max(1, Math.round(natW * scale));
      const targetH = Math.max(1, Math.round(natH * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return file;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.clearRect(0, 0, targetW, targetH);

      if (!preserveTransparency) {
        ctx.fillStyle = '#FBF7F0';
        ctx.fillRect(0, 0, targetW, targetH);
      }

      ctx.drawImage(img, 0, 0, targetW, targetH);

      for (const quality of [0.85, 0.72, 0.58, 0.45]) {
        const blob = await canvasToWebPBlob(canvas, quality);
        bestBlob = blob;
        if (blob.size <= targetBytes) {
          const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';
          return new File([blob], `${baseName}.webp`, {
            type: 'image/webp',
            lastModified: Date.now(),
          });
        }
      }

      widthLimit = Math.max(720, Math.round(widthLimit * 0.72));
    }

    if (bestBlob) {
      const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';
      return new File([bestBlob], `${baseName}.webp`, {
        type: 'image/webp',
        lastModified: Date.now(),
      });
    }

    return file;
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
