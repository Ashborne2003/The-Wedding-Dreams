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
 * Injects Cloudinary automatic format, eco quality, codec, and responsive width
 * (`f_auto,q_auto:eco,vc_auto,w_1280` or `w_720` on mobile) into
 * `res.cloudinary.com/.../video/upload/` URLs if transformations are not present.
 */
export function optimizeCloudinaryVideoUrl(
  url: string,
  isMobile?: boolean
): string {
  const trimmed = (url ?? '').trim();
  if (!trimmed) return '';
  if (!trimmed.includes('res.cloudinary.com/') || !trimmed.includes('/video/upload/')) {
    return trimmed;
  }
  if (trimmed.includes('f_auto') || trimmed.includes('q_auto')) {
    return trimmed;
  }
  const mobile =
    typeof isMobile === 'boolean'
      ? isMobile
      : typeof window !== 'undefined' && window.innerWidth < 768;
  const widthTransform = mobile ? 'w_720' : 'w_1280';
  return trimmed.replace(
    '/video/upload/',
    `/video/upload/f_auto,q_auto:eco,vc_auto,${widthTransform}/`
  );
}

/**
 * Rewrites heavy local Hero poster JPGs (`/images/hero-destination-palace.jpg`,
 * `/images/hero-grand-reception.jpg`, etc.) to Next.js's optimized image endpoint
 * for `<video poster={...}>` attributes.
 */
export function optimizeLocalHeroPoster(url: string): string {
  const trimmed = (url ?? '').trim();
  if (!trimmed) return '';
  if (
    trimmed === '/images/hero-destination-palace.jpg' ||
    trimmed === '/images/hero-grand-reception.jpg'
  ) {
    return `/_next/image?url=${encodeURIComponent(trimmed)}&w=1200&q=70`;
  }
  return trimmed;
}
