'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Film } from 'lucide-react';
import { MediaGalleryItem } from '@/lib/twd-types';
import { buildPrioritizedMediaSlides } from '@/lib/media-priority';
import { useMediaUrl } from '@/hooks/useMediaUrl';
import { useResponsiveVideoSrc } from '@/hooks/useResponsiveVideoSrc';
import { LuxuryImage } from '@/components/ui/LuxuryImage';

interface SmartMediaSliderProps {
  coverImage?: string;
  videoUrl?: string;
  mediaGallery?: MediaGalleryItem[];
  legacyGalleryImages?: string[];
  title: string;
  sizes?: string;
  className?: string;
  imageClassName?: string;
  showBottomScrim?: boolean;
  showVideoBadge?: boolean;
  dotsBottomClass?: string;
  deferOffscreenVideos?: boolean;
  onSurfaceClick?: () => void;
}

/**
 * Muted, looping, inline-autoplaying video renderer for Venue, Vendor,
 * Real Wedding, and Scenography cards.
 * Poster is strictly passed to the native `<video poster={...}>` attribute —
 * never layered on top as a static `<img>`.
 */
function AutoPlaySlideVideo({
  src,
  mobileSrc,
  posterUrl,
  deferOffscreen,
}: {
  src: string;
  mobileSrc?: string;
  posterUrl?: string;
  deferOffscreen: boolean;
}) {
  const { effectiveSrc } = useResponsiveVideoSrc({
    desktopSrc: src,
    mobileSrc,
    quality: 'good',
  });
  const { resolvedUrl: resolvedPoster } = useMediaUrl(posterUrl);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isVisible, setIsVisible] = useState(!deferOffscreen);

  useEffect(() => {
    if (!deferOffscreen || typeof IntersectionObserver === 'undefined') return;

    const videoEl = videoRef.current;
    if (!videoEl) return;

    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0.1 }
    );
    observer.observe(videoEl);
    return () => observer.disconnect();
  }, [deferOffscreen]);

  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || !effectiveSrc) return;

    const shouldPlay =
      !deferOffscreen ||
      typeof IntersectionObserver === 'undefined' ||
      isVisible;
    if (!shouldPlay) {
      videoEl.pause();
      return;
    }

    videoEl.muted = true;
    videoEl.defaultMuted = true;
    const playPromise = videoEl.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Ignore browser autoplay rejection during rapid tab backgrounding
      });
    }

    return () => {
      videoEl.pause();
    };
  }, [deferOffscreen, effectiveSrc, isVisible]);

  if (!effectiveSrc) {
    return <div className="w-full h-full bg-[#1E1614]" />;
  }

  return (
    <video
      ref={videoRef}
      key={effectiveSrc}
      src={effectiveSrc}
      poster={resolvedPoster || '/images/hero-destination-palace.jpg'}
      autoPlay={!deferOffscreen || isVisible}
      muted
      loop
      playsInline
      preload="metadata"
      onLoadedData={(e) => {
        const el = e.currentTarget;
        el.muted = true;
        if (!deferOffscreen || isVisible) el.play().catch(() => {});
      }}
      onCanPlay={(e) => {
        const el = e.currentTarget;
        el.muted = true;
        if ((!deferOffscreen || isVisible) && el.paused) {
          el.play().catch(() => {});
        }
      }}
      className="w-full h-full object-cover object-center"
    />
  );
}

export function SmartMediaSlider({
  coverImage,
  videoUrl,
  mediaGallery,
  legacyGalleryImages,
  title,
  sizes = '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw',
  className = '',
  imageClassName = 'object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]',
  showBottomScrim = true,
  showVideoBadge = true,
  dotsBottomClass = 'bottom-10',
  deferOffscreenVideos = false,
  onSurfaceClick,
}: SmartMediaSliderProps) {
  const slides = useMemo(
    () =>
      buildPrioritizedMediaSlides({
        coverImage,
        videoUrl,
        mediaGallery,
        legacyGalleryImages,
      }),
    [coverImage, videoUrl, mediaGallery, legacyGalleryImages]
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const justSwipedRef = useRef(false);

  const slideCount = slides.length;
  const safeIndex = slideCount > 0 ? activeIndex % slideCount : 0;
  const activeSlide = slides[safeIndex];
  const hasMultiple = slideCount > 1;
  const hasVideo = slides.some((s) => s.type === 'video');

  const goPrev = (e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    if (slideCount <= 1) return;
    setActiveIndex((prev) => (prev - 1 + slideCount) % slideCount);
  };

  const goNext = (e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    if (slideCount <= 1) return;
    setActiveIndex((prev) => (prev + 1) % slideCount);
  };

  const handleSelectDot = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setActiveIndex(idx);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!hasMultiple || e.touches.length !== 1) return;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
    justSwipedRef.current = false;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!hasMultiple || !touchStartRef.current || e.changedTouches.length === 0) {
      return;
    }
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      e.stopPropagation();
      justSwipedRef.current = true;
      if (dx < 0) {
        setActiveIndex((prev) => (prev + 1) % slideCount);
      } else {
        setActiveIndex((prev) => (prev - 1 + slideCount) % slideCount);
      }
      window.setTimeout(() => {
        justSwipedRef.current = false;
      }, 280);
    }
  };

  const handleSurfaceActivate = () => {
    if (justSwipedRef.current) return;
    onSurfaceClick?.();
  };

  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-[#F3EBE0] ${className}`}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Clickable Active Slide Surface */}
      <div
        role={onSurfaceClick ? 'button' : undefined}
        tabIndex={onSurfaceClick ? 0 : undefined}
        aria-label={onSurfaceClick ? `Inspect ${title}` : undefined}
        onClick={onSurfaceClick ? handleSurfaceActivate : undefined}
        onKeyDown={
          onSurfaceClick
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSurfaceClick();
                }
              }
            : undefined
        }
        className={`relative w-full h-full ${
          onSurfaceClick ? 'cursor-pointer focus-visible:outline-none' : ''
        }`}
      >
        {activeSlide ? (
          activeSlide.type === 'video' ? (
            <AutoPlaySlideVideo
              key={`${activeSlide.id}-${activeSlide.url}`}
              src={activeSlide.url}
              mobileSrc={activeSlide.mobileUrl}
              posterUrl={activeSlide.posterUrl}
              deferOffscreen={deferOffscreenVideos}
            />
          ) : (
            <LuxuryImage
              key={`${activeSlide.id}-${activeSlide.url}`}
              src={activeSlide.url}
              alt={activeSlide.caption || title}
              sizes={sizes}
              loading="lazy"
              className={imageClassName}
            />
          )
        ) : (
          <div className="w-full h-full bg-[#F3EBE0]" />
        )}

        {showBottomScrim && (
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1E1614]/62 via-transparent to-transparent" />
        )}
      </div>

      {/* Top-Left Video Indicator Badge */}
      {showVideoBadge && hasVideo && (
        <span className="pointer-events-none absolute top-3.5 left-3.5 z-10 px-2.5 py-1 bg-[#1E1614]/78 backdrop-blur-xs border border-[#F3DF99]/45 text-[#F3DF99] text-[10px] font-medium tracking-[0.08em] uppercase inline-flex items-center gap-1">
          <Film className="w-3 h-3" />
          <span>{activeSlide?.type === 'video' ? 'Playing Film' : 'Video'}</span>
        </span>
      )}

      {/* Interactive Left / Right Arrows + Indicator Dots (strictly stopPropagation) */}
      {hasMultiple && (
        <>
          <button
            type="button"
            onClick={goPrev}
            onMouseDown={(e) => e.stopPropagation()}
            aria-label={`Previous media slide for ${title}`}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 bg-[#FFFDF9]/92 border border-[#C59B27]/55 text-[#1E1614] hover:bg-[#9E1B24] hover:border-[#9E1B24] hover:text-[#FFFDF9] flex items-center justify-center transition-colors shadow-sm cursor-pointer rounded-xl"
          >
            <ChevronLeft className="w-4 h-4" strokeWidth={1.8} />
          </button>

          <button
            type="button"
            onClick={goNext}
            onMouseDown={(e) => e.stopPropagation()}
            aria-label={`Next media slide for ${title}`}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 w-8 h-8 bg-[#FFFDF9]/92 border border-[#C59B27]/55 text-[#1E1614] hover:bg-[#9E1B24] hover:border-[#9E1B24] hover:text-[#FFFDF9] flex items-center justify-center transition-colors shadow-sm cursor-pointer rounded-xl"
          >
            <ChevronRight className="w-4 h-4" strokeWidth={1.8} />
          </button>

          <div
            onClick={(e) => e.stopPropagation()}
            className={`absolute left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-2.5 py-1 bg-[#1E1614]/55 backdrop-blur-xs border border-[#FFFDF9]/25 rounded-2xl ${dotsBottomClass}`}
          >
            {slides.map((slide, idx) => {
              const isActive = idx === safeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={(e) => handleSelectDot(idx, e)}
                  onMouseDown={(e) => e.stopPropagation()}
                  aria-label={`Show ${
                    slide.type === 'video' ? 'video' : 'photo'
                  } slide ${idx + 1} of ${slideCount}`}
                  aria-current={isActive ? 'true' : undefined}
                  className={`h-1.5 transition-all duration-300 cursor-pointer rounded-xl ${
                    isActive
                      ? 'w-5 bg-[#F3DF99]'
                      : 'w-1.5 bg-[#FFFDF9]/60 hover:bg-[#FFFDF9]'
                  }`}
                />
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
