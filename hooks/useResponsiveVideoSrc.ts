'use client';

import { useEffect, useState } from 'react';
import { useMediaUrl } from '@/hooks/useMediaUrl';
import { isIdbMediaUrl } from '@/lib/mediaDB';
import { optimizeCloudinaryVideoUrl } from '@/lib/utils';

export function useIsMobileViewport(breakpointPx = 768): boolean {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia(`(max-width: ${breakpointPx - 1}px)`);
    const sync = () => setIsMobile(mq.matches);
    sync();

    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, [breakpointPx]);

  return isMobile;
}

interface UseResponsiveVideoSrcOptions {
  desktopSrc: string;
  mobileSrc?: string;
  quality?: 'good' | 'best';
}

/**
 * Selects `mobileSrc` on mobile (< 768px) when provided (e.g., vertical 9:16 video)
 * with graceful fallback to `desktopSrc`, resolves IndexedDB media URLs if needed,
 * and upgrades Cloudinary video delivery parameters for crisp mobile & desktop playback.
 */
export function useResponsiveVideoSrc({
  desktopSrc,
  mobileSrc,
  quality = 'good',
}: UseResponsiveVideoSrcOptions): {
  effectiveSrc: string;
  isMobile: boolean;
  isLoading: boolean;
} {
  const isMobile = useIsMobileViewport(768);
  const preferredRaw =
    isMobile && mobileSrc?.trim() ? mobileSrc.trim() : desktopSrc.trim();

  const { resolvedUrl, isLoading } = useMediaUrl(preferredRaw);
  const rawEffective = isIdbMediaUrl(preferredRaw)
    ? resolvedUrl
    : resolvedUrl || preferredRaw;

  const effectiveSrc = optimizeCloudinaryVideoUrl(rawEffective, {
    isMobile,
    quality,
  });

  return { effectiveSrc, isMobile, isLoading };
}
