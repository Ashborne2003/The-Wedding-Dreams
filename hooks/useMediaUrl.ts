'use client';

import { useEffect, useState } from 'react';
import {
  getMediaObjectUrl,
  isIdbMediaUrl,
  revokeMediaObjectUrl,
} from '@/lib/mediaDB';

interface ResolvedState {
  sourceRef: string;
  objectUrl: string | null;
}

/**
 * Resolves `idb://<uuid>` references from IndexedDB into a browser `blob:` URL
 * on mount, and automatically revokes the object URL on unmount or source change
 * so large 100MB–500MB HD videos never leak RAM.
 */
export function useMediaUrl(src: string | undefined | null): {
  resolvedUrl: string;
  isLoading: boolean;
} {
  const normalized = src || '';
  const needsIdb = isIdbMediaUrl(normalized);
  const [resolved, setResolved] = useState<ResolvedState | null>(null);

  useEffect(() => {
    if (!needsIdb) return;

    let cancelled = false;
    let acquired = false;

    void getMediaObjectUrl(normalized).then((objectUrl) => {
      if (cancelled) {
        if (objectUrl) {
          revokeMediaObjectUrl(normalized);
        }
        return;
      }
      acquired = Boolean(objectUrl);
      setResolved({ sourceRef: normalized, objectUrl });
    });

    return () => {
      cancelled = true;
      if (acquired) {
        revokeMediaObjectUrl(normalized);
      }
    };
  }, [needsIdb, normalized]);

  if (!needsIdb) {
    return { resolvedUrl: normalized, isLoading: false };
  }

  if (resolved && resolved.sourceRef === normalized) {
    return { resolvedUrl: resolved.objectUrl || '', isLoading: false };
  }

  return { resolvedUrl: '', isLoading: true };
}
