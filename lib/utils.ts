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

export interface CloudinaryVideoOptions {
  isMobile?: boolean;
  quality?: 'good' | 'best';
}

/**
 * Injects or upgrades Cloudinary high-clarity video streaming transformations
 * (`f_auto,vc_auto,q_auto:good|best,w_1920|w_1080`) into
 * `res.cloudinary.com/.../video/upload/` URLs.
 */
export function optimizeCloudinaryVideoUrl(
  url: string,
  options?: boolean | CloudinaryVideoOptions
): string {
  const trimmed = (url ?? '').trim();
  if (!trimmed) return '';
  if (
    !trimmed.includes('res.cloudinary.com/') ||
    !trimmed.includes('/video/upload/')
  ) {
    return trimmed;
  }

  const opts: CloudinaryVideoOptions =
    typeof options === 'boolean' ? { isMobile: options } : options ?? {};

  const mobile =
    typeof opts.isMobile === 'boolean'
      ? opts.isMobile
      : typeof window !== 'undefined' && window.innerWidth < 768;
  const quality = opts.quality === 'best' ? 'best' : 'good';
  const widthTransform = mobile ? 'w_1080' : 'w_1920';

  if (trimmed.includes('f_auto') || trimmed.includes('q_auto')) {
    // Upgrade any aggressive legacy compression/small-width transforms
    const [prefix, rest] = trimmed.split('/video/upload/');
    if (!rest) return trimmed;
    const segments = rest.split('/');
    const firstSeg = segments[0] ?? '';
    const looksLikeTransform =
      firstSeg.includes('q_auto') ||
      firstSeg.includes('f_auto') ||
      firstSeg.includes('w_');
    if (!looksLikeTransform) return trimmed;

    let upgraded = firstSeg
      .replace(/q_auto:(?:eco|low|good|best)/g, `q_auto:${quality}`)
      .replace(/\bq_auto\b(?!:)/g, `q_auto:${quality}`)
      .replace(/\bw_(?:480|640|720|960|1280)\b/g, widthTransform);

    if (!upgraded.includes('vc_auto')) {
      upgraded = `vc_auto,${upgraded}`;
    }
    if (!upgraded.includes('w_')) {
      upgraded = `${upgraded},${widthTransform}`;
    }

    segments[0] = upgraded;
    return `${prefix}/video/upload/${segments.join('/')}`;
  }

  return trimmed.replace(
    '/video/upload/',
    `/video/upload/f_auto,vc_auto,q_auto:${quality},${widthTransform}/`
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
