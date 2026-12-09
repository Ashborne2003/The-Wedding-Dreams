'use client';

import React, { useEffect, useRef, useState } from 'react';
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
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const [hasEnteredView, setHasEnteredView] = useState(false);
  const [isInView, setIsInView] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (typeof IntersectionObserver === 'undefined') {
      setHasEnteredView(true);
      setIsInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const intersecting = entry.isIntersecting;
        setIsInView(intersecting);
        if (intersecting) {
          setHasEnteredView(true);
        }
      },
      { rootMargin: '150px 0px', threshold: 0.01 }
    );

    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !hasEnteredView) return;

    if (prefersReducedMotion || !isInView) {
      el.pause();
      return;
    }

    el.play().catch(() => {
      // Autoplay may be deferred by browser power-saving policies
    });
  }, [hasEnteredView, isInView, prefersReducedMotion]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      {hasEnteredView && src ? (
        <video
          ref={videoRef}
          src={src}
          autoPlay={!prefersReducedMotion}
          loop
          muted
          playsInline
          preload="none"
          aria-hidden="true"
          className="w-full h-auto object-contain mix-blend-multiply"
          style={{
            maskImage:
              'radial-gradient(ellipse at center, black 58%, transparent 100%)',
            WebkitMaskImage:
              'radial-gradient(ellipse at center, black 58%, transparent 100%)',
          }}
        >
          <track kind="captions" />
        </video>
      ) : null}
    </div>
  );
}
