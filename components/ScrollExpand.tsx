'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useResponsiveVideoSrc } from '@/hooks/useResponsiveVideoSrc';

export interface ScrollExpandProps {
  src: string;
  mobileSrc?: string;
  mediaType?: 'image' | 'video';
  poster?: string;
  alt?: string;
  title?: string;
  scrollHint?: string;
  startWidth?: number;
  startHeight?: number;
  startRadius?: number;
  endRadius?: number;
  mediaZoom?: number;
  scrollDistance?: number;
  holdDistance?: number;
  smoothing?: number;
  overlayScrim?: number;
  useWindowScroll?: boolean;
  children?: React.ReactNode;
  className?: string;
}

function clamp01(val: number): number {
  return Math.min(1, Math.max(0, val));
}

function isVideoSrc(url: string): boolean {
  return /\.(mp4|webm|mov)(\?|$)/i.test(url);
}

export function ScrollExpand({
  src,
  mobileSrc,
  mediaType,
  poster,
  alt = 'The Wedding Dreams® Atelier Showcase',
  title,
  scrollHint = 'Scroll to step inside',
  startWidth = 48,
  startHeight = 60,
  startRadius = 24,
  endRadius = 0,
  mediaZoom = 1.25,
  scrollDistance = 1.1,
  holdDistance = 0.25,
  smoothing = 0.1,
  overlayScrim = 0.5,
  useWindowScroll = true,
  children,
  className = '',
}: ScrollExpandProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);

  const targetProgressRef = useRef(0);
  const currentProgressRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const [viewportHeight, setViewportHeight] = useState(900);
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  const effectiveStartWidth = isMobileViewport
    ? Math.max(startWidth, 76)
    : startWidth;
  const effectiveMediaZoom = isMobileViewport
    ? Math.min(mediaZoom, 1.06)
    : mediaZoom;
  const isVideo = mediaType === 'video' || (!mediaType && isVideoSrc(src));
  const { effectiveSrc: responsiveVideoSrc } = useResponsiveVideoSrc({
    desktopSrc: isVideo ? src : '',
    mobileSrc: isVideo ? mobileSrc : undefined,
    quality: 'good',
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const updateSize = () => {
      setViewportHeight(window.innerHeight || 900);
      setIsMobileViewport(window.innerWidth < 640);
    };
    updateSize();

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && outerRef.current) {
      ro = new ResizeObserver(updateSize);
      ro.observe(outerRef.current);
    }
    window.addEventListener('resize', updateSize, { passive: true });
    return () => {
      window.removeEventListener('resize', updateSize);
      ro?.disconnect();
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const prefersReduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const applyVisuals = (p: number) => {
      const frame = frameRef.current;
      const media = mediaRef.current;
      const titleEl = titleRef.current;
      const contentEl = contentRef.current;
      const hintEl = hintRef.current;
      if (!frame || !media) return;

      const curW = effectiveStartWidth + (100 - effectiveStartWidth) * p;
      const curH = startHeight + (100 - startHeight) * p;
      const insetX = Math.max(0, (100 - curW) / 2);
      const insetY = Math.max(0, (100 - curH) / 2);
      const radius = startRadius + (endRadius - startRadius) * p;

      frame.style.clipPath = `inset(${insetY.toFixed(2)}% ${insetX.toFixed(2)}% ${insetY.toFixed(2)}% ${insetX.toFixed(2)}% round ${radius.toFixed(1)}px)`;

      const zoom = effectiveMediaZoom - (effectiveMediaZoom - 1) * p;
      media.style.transform = `scale(${zoom.toFixed(4)})`;

      if (titleEl) {
        const titleFade = clamp01(1 - p * 2.1);
        titleEl.style.opacity = String(titleFade);
        titleEl.style.transform = `translate3d(0, ${(-p * 36).toFixed(1)}px, 0)`;
      }

      if (hintEl) {
        const hintFade = clamp01(1 - p * 3.2);
        hintEl.style.opacity = String(hintFade);
      }

      if (contentEl) {
        const contentP = clamp01((p - 0.55) / 0.35);
        contentEl.style.opacity = String(contentP);
        contentEl.style.transform = `translate3d(0, ${((1 - contentP) * 28).toFixed(1)}px, 0)`;
        contentEl.style.pointerEvents = contentP > 0.4 ? 'auto' : 'none';
      }
    };

    if (prefersReduced) {
      applyVisuals(1);
      return;
    }

    const computeTarget = () => {
      const outer = outerRef.current;
      if (!outer) return;
      const rect = outer.getBoundingClientRect();
      const totalScrollable = Math.max(
        1,
        outer.offsetHeight - window.innerHeight
      );
      const scrolled = -rect.top;
      const expandPortion = Math.max(
        0.15,
        scrollDistance / (scrollDistance + holdDistance)
      );
      const raw = clamp01(scrolled / (totalScrollable * expandPortion));
      targetProgressRef.current = raw;
    };

    const tick = () => {
      computeTarget();
      const target = targetProgressRef.current;
      const current = currentProgressRef.current;
      const next = current + (target - current) * smoothing;
      currentProgressRef.current =
        Math.abs(target - next) < 0.0005 ? target : next;

      applyVisuals(currentProgressRef.current);
      rafRef.current = window.requestAnimationFrame(tick);
    };

    if (useWindowScroll) {
      window.addEventListener('scroll', computeTarget, { passive: true });
    }
    rafRef.current = window.requestAnimationFrame(tick);

    return () => {
      if (useWindowScroll) {
        window.removeEventListener('scroll', computeTarget);
      }
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, [
    effectiveStartWidth,
    startHeight,
    startRadius,
    endRadius,
    effectiveMediaZoom,
    scrollDistance,
    holdDistance,
    smoothing,
    useWindowScroll,
  ]);

  const totalHeightVh = Math.round((1 + scrollDistance + holdDistance) * 100);
  const optimizedImgSrc = src.startsWith('/images/')
    ? `/_next/image?url=${encodeURIComponent(src)}&w=1920&q=80`
    : src;

  return (
    <div
      ref={outerRef}
      style={{ height: `${totalHeightVh}vh`, minHeight: `${viewportHeight}px` }}
      className={`relative w-full ${className}`}
    >
      <div className="sticky top-0 h-[72vh] sm:h-[80vh] md:h-[100dvh] w-full flex items-center justify-center overflow-x-clip">
        <div
          ref={frameRef}
          style={{
            clipPath: `inset(${(100 - startHeight) / 2}% ${(100 - effectiveStartWidth) / 2}% ${(100 - startHeight) / 2}% ${(100 - effectiveStartWidth) / 2}% round ${startRadius}px)`,
          }}
          className="relative w-full h-full will-change-[clip-path] overflow-hidden bg-[#1E1614]"
        >
          <div
            ref={mediaRef}
            style={{ transform: `scale(${effectiveMediaZoom})` }}
            className="absolute inset-0 w-full h-full will-change-transform"
          >
            {isVideo ? (
              <video
                src={responsiveVideoSrc || src}
                poster={poster || '/images/hero-destination-palace.jpg'}
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                aria-hidden="true"
                className="w-full h-full object-cover object-center"
              >
                <track kind="captions" />
              </video>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={optimizedImgSrc}
                alt={alt}
                loading="lazy"
                className="w-full h-full object-cover object-center"
              />
            )}
          </div>

          {/* Luxury Scrim */}
          <div
            aria-hidden="true"
            style={{ opacity: overlayScrim }}
            className="absolute inset-0 bg-gradient-to-t from-[#1E1614] via-[#1E1614]/65 to-[#1E1614]/45 pointer-events-none"
          />

          {/* Initial Centered Title */}
          {title ? (
            <div
              ref={titleRef}
              className="absolute inset-0 z-10 flex flex-col items-center justify-center px-4 sm:px-6 text-center pointer-events-none"
            >
              <div className="bg-[radial-gradient(ellipse_at_center,rgba(20,10,12,0.55)_0%,transparent_70%)] px-6 py-4 sm:px-8 sm:py-5 rounded-2xl max-w-[92%] mx-auto">
                <h2 className="font-serif font-normal tracking-tight text-[#FBF7F0] text-[clamp(1.5rem,4.8vw,4.5rem)] leading-[1.12] max-w-[88%] mx-auto whitespace-normal text-balance drop-shadow-[0_4px_20px_rgba(0,0,0,0.65)]">
                  {title}
                </h2>
              </div>
            </div>
          ) : null}

          {/* Scroll Hint */}
          {scrollHint ? (
            <div
              ref={hintRef}
              className="absolute bottom-10 inset-x-0 z-10 flex justify-center pointer-events-none"
            >
              <span className="text-[#C59B27]/90 uppercase tracking-[0.2em] text-xs font-medium">
                {scrollHint}
              </span>
            </div>
          ) : null}

          {/* Revealed Overlay Content */}
          {children ? (
            <div
              ref={contentRef}
              style={{ opacity: 0, pointerEvents: 'none' }}
              className="relative z-20 h-full w-full flex items-center justify-center px-5 sm:px-8"
            >
              {children}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default ScrollExpand;
