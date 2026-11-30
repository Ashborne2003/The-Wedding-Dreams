'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Film, Image as ImageIcon } from 'lucide-react';
import { MediaGalleryItem } from '@/lib/twd-types';
import { buildPrioritizedMediaSlides } from '@/lib/media-priority';
import { LuxuryImage } from '@/components/ui/LuxuryImage';
import { LuxuryVideoPlayer } from '@/components/ui/LuxuryVideoPlayer';

interface MediaDetailStageProps {
  coverImage?: string;
  videoUrl?: string;
  title: string;
  mediaGallery?: MediaGalleryItem[];
  legacyGalleryImages?: string[];
  aspectClass?: string;
}

export function MediaDetailStage({
  coverImage,
  videoUrl,
  title,
  mediaGallery,
  legacyGalleryImages,
  aspectClass = 'aspect-[4/3] md:aspect-auto md:min-h-[540px]',
}: MediaDetailStageProps) {
  // Unified Video-First Priority: Slide 1 is ALWAYS Video when present, Slide 2+ are Photos
  const items = useMemo(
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

  const safeIndex = items.length > 0 ? activeIndex % items.length : 0;
  const activeItem = items[safeIndex] || {
    id: 'fallback',
    type: 'image' as const,
    url: coverImage || '/images/hero-destination-palace.jpg',
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (items.length <= 1 || e.touches.length !== 1) return;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (
      items.length <= 1 ||
      !touchStartRef.current ||
      e.changedTouches.length === 0
    ) {
      return;
    }
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      e.stopPropagation();
      if (dx < 0) {
        setActiveIndex((prev) => (prev + 1) % items.length);
      } else {
        setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
      }
    }
  };

  return (
    <div
      className={`relative w-full bg-[#F3EBE0] overflow-hidden ${aspectClass}`}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {activeItem.type === 'video' ? (
        <LuxuryVideoPlayer
          key={`${activeItem.id}-${activeItem.url}`}
          src={activeItem.url}
          posterUrl={activeItem.posterUrl}
          title={activeItem.caption || activeItem.fileName || title}
          autoPlayOnMount
          defaultMuted
          loop
          objectFit="cover"
        />
      ) : (
        <LuxuryImage
          key={`${activeItem.id}-${activeItem.url}`}
          src={activeItem.url}
          alt={activeItem.caption || title}
          sizes="(max-width: 1024px) 100vw, 55vw"
        />
      )}

      {/* Frame Switcher Controls (when multiple photos/videos exist) */}
      {items.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
            }}
            aria-label="Previous media item"
            className="absolute left-3 top-1/2 -translate-y-1/2 z-30 w-9 h-9 bg-[#FFFDF9]/92 border border-[#C59B27]/55 text-[#1E1614] hover:border-[#9E1B24] hover:text-[#9E1B24] flex items-center justify-center transition-colors cursor-pointer rounded-xl"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setActiveIndex((prev) => (prev + 1) % items.length);
            }}
            aria-label="Next media item"
            className="absolute right-3 top-1/2 -translate-y-1/2 z-30 w-9 h-9 bg-[#FFFDF9]/92 border border-[#C59B27]/55 text-[#1E1614] hover:border-[#9E1B24] hover:text-[#9E1B24] flex items-center justify-center transition-colors cursor-pointer rounded-xl"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <div
            onClick={(e) => e.stopPropagation()}
            className={`absolute left-3 right-3 z-30 flex items-center justify-center gap-1.5 flex-wrap pointer-events-none ${
              activeItem.type === 'video' ? 'top-3.5' : 'bottom-3.5'
            }`}
          >
            {items.map((item, idx) => {
              const active = idx === safeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveIndex(idx);
                  }}
                  className={`pointer-events-auto px-2.5 py-1 text-[11px] border backdrop-blur-sm inline-flex items-center gap-1 transition-colors cursor-pointer tabular-nums rounded-xl ${
                    active
                      ? 'border-[#9E1B24] bg-[#FFFDF9]/95 text-[#9E1B24] font-medium'
                      : 'border-[#FFFDF9]/50 bg-[#1E1614]/55 text-[#FFFDF9] hover:border-[#F3DF99]'
                  }`}
                >
                  {item.type === 'video' ? (
                    <Film className="w-3 h-3" />
                  ) : (
                    <ImageIcon className="w-3 h-3" />
                  )}
                  <span>
                    {item.type === 'video' ? `Film 0${idx + 1}` : `0${idx + 1}`}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
