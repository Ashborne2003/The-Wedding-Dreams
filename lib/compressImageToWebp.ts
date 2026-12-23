/**
 * Browser-native client-side WebP image compressor using HTML5 Canvas.
 * - Compresses ONLY `image/jpeg`, `image/png`, and `image/webp` files larger than 200 KB.
 * - Videos, SVGs, GIFs, and files <= 200 KB are returned untouched.
 * - Resizes images wider than `maxWidth` (default 1920px) while preserving aspect ratio.
 * - Falls back gracefully to the original file if Canvas conversion fails or grows the file.
 */

export const WEBP_COMPRESS_MIN_BYTES = 200 * 1024; // 200 KB
export const WEBP_DEFAULT_MAX_WIDTH = 1920;
export const WEBP_DEFAULT_QUALITY = 0.82;

const COMPRESSIBLE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

export interface CompressImageToWebpOptions {
  maxWidth?: number;
  quality?: number;
  minBytes?: number;
}

export interface CompressImageToWebpResult {
  file: File;
  originalBytes: number;
  compressedBytes: number;
  compressed: boolean;
  savingsLabel: string;
}

export function formatMediaBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function toWebpFilename(originalName: string): string {
  const base = originalName.replace(/\.[^/.]+$/, '').trim() || 'image';
  return `${base}.webp`;
}

export async function compressImageToWebp(
  file: File,
  options: CompressImageToWebpOptions = {}
): Promise<CompressImageToWebpResult> {
  const originalBytes = file.size;
  const maxWidth = options.maxWidth ?? WEBP_DEFAULT_MAX_WIDTH;
  const quality = options.quality ?? WEBP_DEFAULT_QUALITY;
  const minBytes = options.minBytes ?? WEBP_COMPRESS_MIN_BYTES;

  const untouched: CompressImageToWebpResult = {
    file,
    originalBytes,
    compressedBytes: originalBytes,
    compressed: false,
    savingsLabel: formatMediaBytes(originalBytes),
  };

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return untouched;
  }

  // Strictly leave videos, SVGs, GIFs, and small files untouched
  const mime = (file.type || '').toLowerCase();
  if (!COMPRESSIBLE_MIME_TYPES.has(mime) || originalBytes <= minBytes) {
    return untouched;
  }

  try {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new window.Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Image decode failed.'));
        el.src = objectUrl;
      });

      const naturalW = img.naturalWidth || 1;
      const naturalH = img.naturalHeight || 1;
      const scale = naturalW > maxWidth ? maxWidth / naturalW : 1;
      const targetW = Math.max(1, Math.round(naturalW * scale));
      const targetH = Math.max(1, Math.round(naturalH * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return untouched;

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, targetW, targetH);

      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob((b) => resolve(b), 'image/webp', quality);
      });

      if (!blob || blob.size === 0 || blob.size >= originalBytes) {
        return untouched;
      }

      const optimizedFile = new File([blob], toWebpFilename(file.name), {
        type: 'image/webp',
        lastModified: Date.now(),
      });

      return {
        file: optimizedFile,
        originalBytes,
        compressedBytes: optimizedFile.size,
        compressed: true,
        savingsLabel: `${formatMediaBytes(originalBytes)} → ${formatMediaBytes(optimizedFile.size)}`,
      };
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    // Graceful fallback to original file if Canvas conversion fails
    return untouched;
  }
}
