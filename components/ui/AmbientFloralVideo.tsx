'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';

export const FLORAL_VIDEOS = {
  bottom: '/assets/floral/flowervid-b.mp4',
  topLeft: '/assets/floral/flowervid-tl.mp4',
  topRight: '/assets/floral/flowervid-tr.mp4',
} as const;

interface AmbientFloralVideoProps {
  src: string;
  className?: string;
  videoClassName?: string;
  disableEdgeMask?: boolean;
}

export function AmbientFloralVideo({
  src,
  className = '',
  videoClassName = 'w-full h-auto object-contain',
  disableEdgeMask = false,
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
          className={`${videoClassName} mix-blend-multiply`}
          style={
            disableEdgeMask
              ? undefined
              : {
                  maskImage:
                    'radial-gradient(ellipse at center, black 62%, transparent 98%)',
                  WebkitMaskImage:
                    'radial-gradient(ellipse at center, black 62%, transparent 98%)',
                }
          }
        >
          <track kind="captions" />
        </video>
      ) : null}
    </div>
  );
}
