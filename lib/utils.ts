import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Races a promise against a timeout so network/auth calls never hang indefinitely.
 */
export async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs = 8000,
  operationName = 'Request'
): Promise<T> {
  let timerId: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timerId = setTimeout(() => {
      reject(
        new Error(
          `${operationName} timed out after ${Math.round(timeoutMs / 1000)}s. Please check your connection and try again.`
        )
      );
    }, timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timerId !== undefined) {
      clearTimeout(timerId);
    }
  }
}

/**
 * Injects Cloudinary automatic format, eco quality, and codec optimization
 * (`f_auto,q_auto:eco,vc_auto`) into `res.cloudinary.com/.../video/upload/` URLs.
 */
export function optimizeCloudinaryVideoUrl(url: string): string {
  const trimmed = (url ?? '').trim();
  if (!trimmed) return '';
  if (!trimmed.includes('res.cloudinary.com/') || !trimmed.includes('/video/upload/')) {
    return trimmed;
  }
  if (trimmed.includes('f_auto') || trimmed.includes('q_auto')) {
    return trimmed;
  }
  return trimmed.replace(
    '/video/upload/',
    '/video/upload/f_auto,q_auto:eco,vc_auto/'
  );
}
