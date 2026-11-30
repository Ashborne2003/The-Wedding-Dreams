'use client';

import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';

export const FLORAL_VIDEOS = {
  flower1: '/assets/floral/flower-1_3789beaa.mp4',
  flower2: '/assets/floral/flower-2_8a994531.mp4',
  flower3: '/assets/floral/flower-3_8cfd3e05.mp4',
  flower4: '/assets/floral/flowers-4_adc43077.mp4',
  flower5: '/assets/floral/flower-5_8e94f9dc.mp4',
} as const;

interface AmbientFloralVideoProps {
  src: string;
  className?: string;
}

export function AmbientFloralVideo({
  src,
  className = '',
}: AmbientFloralVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    if (prefersReducedMotion) {
      el.pause();
    } else {
      el.play().catch(() => {
        // Autoplay may be deferred by browser power-saving policies
      });
    }
  }, [prefersReducedMotion]);

  return (
    <video
      ref={videoRef}
      src={src}
      autoPlay={!prefersReducedMotion}
      loop
      muted
      playsInline
      preload="metadata"
      aria-hidden="true"
      className={`pointer-events-none select-none mix-blend-multiply h-auto object-contain ${className}`}
      style={{
        maskImage: 'radial-gradient(ellipse at center, black 58%, transparent 100%)',
        WebkitMaskImage:
          'radial-gradient(ellipse at center, black 58%, transparent 100%)',
      }}
    />
  );
}
