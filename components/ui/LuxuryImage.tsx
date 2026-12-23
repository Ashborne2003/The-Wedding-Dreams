'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Flower2 } from 'lucide-react';
import { useMediaUrl } from '@/hooks/useMediaUrl';

interface LuxuryImageProps {
  src: string;
  alt: string;
  className?: string;
  sizes?: string;
  priority?: boolean;
  loading?: 'lazy' | 'eager';
  fallbackTitle?: string;
}

function isNextOptimizableUrl(src: string): boolean {
  if (!src) return false;
  if (src.startsWith('/')) return true;
  try {
    const parsed = new URL(src);
    return parsed.hostname === 'picsum.photos';
  } catch {
    return false;
  }
}

export function LuxuryImage({
  src,
  alt,
  className = 'object-cover',
  sizes = '(max-width: 768px) 100vw, 50vw',
  priority = false,
  loading,
  fallbackTitle,
}: LuxuryImageProps) {
  const { resolvedUrl, isLoading } = useMediaUrl(src);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="absolute inset-0 bg-[#F3EBE0] animate-pulse" />
    );
  }

  const hasError = !resolvedUrl || failedSrc === resolvedUrl;

  if (hasError) {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#F3EBE0] border border-[#C59B27]/30 px-6 text-center">
        <Flower2 className="w-6 h-6 text-[#C59B27] mb-3" strokeWidth={1.25} />
        <p className="font-serif text-lg text-[#1E1614] tracking-wide">
          {fallbackTitle || alt}
        </p>
        <span className="mt-1 text-xs text-[#5C4F47]">
          The Wedding Dreams® Archive
        </span>
      </div>
    );
  }

  // Use native <img> for IndexedDB blob URLs, CMS base64 data URLs, or arbitrary external URLs
  if (!isNextOptimizableUrl(resolvedUrl)) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={resolvedUrl}
        alt={alt}
        loading={loading}
        referrerPolicy="no-referrer"
        onError={() => setFailedSrc(resolvedUrl)}
        className={`absolute inset-0 w-full h-full ${className}`}
      />
    );
  }

  return (
    <Image
      src={resolvedUrl}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      loading={loading ?? (priority ? 'eager' : 'lazy')}
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(resolvedUrl)}
      className={className}
    />
  );
}
