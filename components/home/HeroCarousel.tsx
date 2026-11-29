'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Handshake,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import {
  CELEBRATION_THEMES,
  GUEST_COUNT_OPTIONS,
  HeroSlideItem,
  LOCATIONS,
  VENDOR_CATEGORIES,
  VENUE_CATEGORIES,
} from '@/lib/twd-types';
import { isIdbMediaUrl } from '@/lib/mediaDB';
import { useMediaUrl } from '@/hooks/useMediaUrl';
import { LuxuryImage } from '@/components/ui/LuxuryImage';
import { MagneticButton } from '@/components/ui/MagneticButton';

type HeroSlideWithSnakeCase = HeroSlideItem & {
  video_url?: string;
  poster_url?: string;
};

function getHeroSlideVideoUrl(slide: HeroSlideItem | undefined): string {
  if (!slide) return '';
  const extended = slide as HeroSlideWithSnakeCase;
  return (extended.videoUrl || extended.video_url || '').trim();
}

function getHeroSlidePosterUrl(slide: HeroSlideItem | undefined): string {
  if (!slide) return '';
  const extended = slide as HeroSlideWithSnakeCase;
  return (extended.posterUrl || extended.poster_url || '').trim();
}

const MAX_HERO_VIDEO_SECONDS = 30;
const FALLBACK_IMAGE_SLIDE_MS = 6000;

/**
 * Strict Video-First Active Hero Slide Layer (30s Max Cap + Natural End Advance):
 * - Renders the `<video>` element directly with `autoPlay muted playsInline preload="auto"` (no `loop`).
 * - Passes `poster` strictly as the native `<video poster={...}>` attribute for loading.
 * - Resets `video.currentTime = 0` and triggers `.play().catch(() => {})` on activation.
 * - Advances smoothly on `onEnded` (for videos < 30s) or the moment `currentTime >= 30` via `onTimeUpdate`.
 */
function ActiveHeroVideoLayer({
  videoUrl,
  posterUrl,
  slideId,
  slideEpoch,
  isMuted,
  onAdvanceNext,
}: {
  videoUrl: string;
  posterUrl: string;
  slideId: string;
  slideEpoch: number;
  isMuted: boolean;
  onAdvanceNext: () => void;
}) {
  const { resolvedUrl } = useMediaUrl(videoUrl);
  const { resolvedUrl: resolvedPoster } = useMediaUrl(posterUrl);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hasAdvancedRef = useRef(false);
  const isMutedRef = useRef(isMuted);

  const effectiveVideoUrl = isIdbMediaUrl(videoUrl)
    ? resolvedUrl
    : resolvedUrl || videoUrl;

  const triggerAdvanceOnce = useCallback(() => {
    if (hasAdvancedRef.current) return;
    hasAdvancedRef.current = true;
    const videoEl = videoRef.current;
    if (videoEl && !videoEl.paused) {
      videoEl.pause();
    }
    onAdvanceNext();
  }, [onAdvanceNext]);

  // Keep mute state synced without resetting video playback position or timer
  useEffect(() => {
    isMutedRef.current = isMuted;
    const videoEl = videoRef.current;
    if (videoEl) {
      videoEl.muted = isMuted;
    }
  }, [isMuted]);

  // Reset currentTime to 0 and start playing whenever this slide activates
  useEffect(() => {
    hasAdvancedRef.current = false;
    const videoEl = videoRef.current;
    if (!videoEl || !effectiveVideoUrl) return;

    try {
      videoEl.currentTime = 0;
    } catch {
      // Metadata not loaded yet; fresh stream begins at 0
    }
    videoEl.muted = isMutedRef.current;

    const playAttempt = videoEl.play();
    if (playAttempt && typeof playAttempt.catch === 'function') {
      playAttempt.catch(() => {
        // If unmuted autoplay is blocked by browser policy, fallback to muted autoplay
        videoEl.muted = true;
        videoEl.play().catch(() => {});
      });
    }

    return () => {
      videoEl.pause();
    };
  }, [effectiveVideoUrl, slideId, slideEpoch]);

  return (
    <div className="absolute inset-0 w-full h-full">
      <video
        ref={videoRef}
        key={`${slideId}-${slideEpoch}-${effectiveVideoUrl || 'loading'}`}
        src={effectiveVideoUrl || undefined}
        poster={resolvedPoster || undefined}
        autoPlay
        muted={isMuted}
        playsInline
        preload="auto"
        onLoadedData={(e) => {
          const el = e.currentTarget;
          if (hasAdvancedRef.current) return;
          el.muted = isMutedRef.current;
          el.play().catch(() => {});
        }}
        onCanPlay={(e) => {
          const el = e.currentTarget;
          if (hasAdvancedRef.current) return;
          if (el.paused) {
            el.muted = isMutedRef.current;
            el.play().catch(() => {});
          }
        }}
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          if (el.currentTime >= MAX_HERO_VIDEO_SECONDS) {
            el.pause();
            triggerAdvanceOnce();
          }
        }}
        onEnded={() => {
          triggerAdvanceOnce();
        }}
        className="w-full h-full object-cover brightness-[1.06]"
      />
    </div>
  );
}

export function HeroCarousel() {
  const { data, applyShortlistAndNavigate, navigateTo } = useTWDData();
  const prefersReducedMotion = useReducedMotion();
  const slides = data.siteContent.heroSlides;
  const [activeSlide, setActiveSlide] = useState(0);
  const [slideEpoch, setSlideEpoch] = useState(0);
  const [isMuted, setIsMuted] = useState(true);

  // Interactive Shortlist Bar State
  const [selectedLocation, setSelectedLocation] = useState('');
  const [selectedVenueCategory, setSelectedVenueCategory] = useState('');
  const [selectedVendorCategory, setSelectedVendorCategory] = useState('');
  const [selectedGuestCount, setSelectedGuestCount] = useState('');
  const [selectedTheme, setSelectedTheme] = useState('');

  const slideCount = Math.max(1, slides.length);
  const safeActiveIndex = activeSlide % slideCount;
  const currentSlide = slides[safeActiveIndex] || slides[0];
  const currentSlideVideoUrl = getHeroSlideVideoUrl(currentSlide);
  const currentSlidePosterUrl = getHeroSlidePosterUrl(currentSlide);
  const activeSlideHasVideo = Boolean(currentSlideVideoUrl);

  const handleAdvanceNext = useCallback(() => {
    setActiveSlide((prev) => (prev + 1) % slideCount);
    setSlideEpoch((e) => e + 1);
  }, [slideCount]);

  const handlePrev = useCallback(() => {
    setActiveSlide((prev) => (prev - 1 + slideCount) % slideCount);
    setSlideEpoch((e) => e + 1);
  }, [slideCount]);

  const handleNext = useCallback(() => {
    setActiveSlide((prev) => (prev + 1) % slideCount);
    setSlideEpoch((e) => e + 1);
  }, [slideCount]);

  const handleSelectSlide = useCallback((idx: number) => {
    setActiveSlide(idx);
    setSlideEpoch((e) => e + 1);
  }, []);

  // Fallback timeout synced to the active slide:
  // - Video slides: 30-second hard ceiling (backs up onTimeUpdate & onEnded)
  // - Image-only fallback slides: 6-second auto-advance
  useEffect(() => {
    const durationMs = activeSlideHasVideo
      ? MAX_HERO_VIDEO_SECONDS * 1000
      : FALLBACK_IMAGE_SLIDE_MS;

    const timerId = window.setTimeout(() => {
      handleAdvanceNext();
    }, durationMs);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [safeActiveIndex, slideEpoch, activeSlideHasVideo, handleAdvanceNext]);

  const handleExplore = (e: React.FormEvent) => {
    e.preventDefault();
    applyShortlistAndNavigate({
      location: selectedLocation,
      venueCategory: selectedVenueCategory,
      vendorCategory: selectedVendorCategory,
      guestCount: selectedGuestCount,
      theme: selectedTheme,
    });
  };

  return (
    <section
      aria-label="The Wedding Dreams Hero Showcase"
      className="relative min-h-screen w-full flex flex-col justify-between bg-[#F3EBE0] overflow-hidden"
    >
      {/* Preload metadata for inactive remote slides so transitions start instantaneously */}
      <div className="hidden" aria-hidden="true">
        {slides.map((slide, idx) => {
          if (idx === safeActiveIndex) return null;
          const slideVid = getHeroSlideVideoUrl(slide);
          if (!slideVid || isIdbMediaUrl(slideVid)) return null;
          return (
            <video
              key={`meta-${slide.id}`}
              src={slideVid}
              preload="metadata"
              muted
              playsInline
            />
          );
        })}
      </div>

      {/* Full-Bleed Multi-Slide Video-First Hero Layer */}
      <div className="absolute inset-0 z-0">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${currentSlide.id}-${slideCount === 1 ? slideEpoch : 'active'}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0"
          >
            {currentSlideVideoUrl ? (
              /* Strict Video-First: Always render <video> directly with native poster attribute (no loop, 30s max cap) */
              <ActiveHeroVideoLayer
                key={`${currentSlide.id}-${slideEpoch}-${currentSlideVideoUrl}`}
                slideId={currentSlide.id}
                slideEpoch={slideEpoch}
                videoUrl={currentSlideVideoUrl}
                posterUrl={currentSlidePosterUrl}
                isMuted={isMuted}
                onAdvanceNext={handleAdvanceNext}
              />
            ) : (
              /* Fallback only when a slide has NO videoUrl configured */
              <div className="absolute inset-0 animate-ken-burns">
                <LuxuryImage
                  src={currentSlidePosterUrl || '/images/hero-destination-palace.jpg'}
                  alt={currentSlide.category}
                  priority
                  sizes="100vw"
                  className="object-cover object-center brightness-[1.06] saturate-[1.05]"
                />
              </div>
            )}

            {/* Warm Sunlit Champagne-Espresso Scrim — crisp contrast over both sunlit & evening video frames */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#1E1614]/68 via-[#261913]/34 to-[#1E1614]/18" />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1E1614]/42 via-transparent to-[#1E1614]/38" />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Main Editorial Center/Left Overlay */}
      <div className="relative z-10 flex-1 flex flex-col justify-center max-w-[1440px] w-full mx-auto px-5 sm:px-8 lg:px-12 pt-28 sm:pt-32 pb-8 sm:pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-8 space-y-5 sm:space-y-6">
            {/* Unboxed Slide Kicker & Region Note (fixed min-h prevents CLS) */}
            <div className="min-h-[1.5rem]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`kicker-${currentSlide.id}`}
                  initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm tracking-[0.14em] text-[#F3DF99] drop-shadow-[0_1px_6px_rgba(30,22,20,0.55)]"
                >
                  <span className="tabular-nums font-medium">
                    {currentSlide.indexLabel}
                  </span>
                  <span aria-hidden="true" className="text-[#F3DF99]/70">
                    ·
                  </span>
                  <span className="font-medium text-[#FFFDF9]">
                    {currentSlide.category}
                  </span>
                  <span
                    aria-hidden="true"
                    className="text-[#F3DF99]/70 hidden sm:inline"
                  >
                    ·
                  </span>
                  <span className="text-[#FFFDF9]/90 tracking-normal hidden sm:inline">
                    {currentSlide.locationNote}
                  </span>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Primary Editorial Headline */}
            <motion.h1
              initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
              className="font-serif text-[clamp(2.65rem,5.8vw,5.25rem)] leading-[1.03] font-normal text-[#FFFDF9] tracking-[-0.015em] text-balance max-w-3xl drop-shadow-[0_2px_20px_rgba(30,22,20,0.55)]"
            >
              Dream, plan{' '}
              <span className="italic text-[#F3DF99] font-normal">
                aur celebrate
              </span>
            </motion.h1>

            {/* Brand Tagline & Slide Copy (fixed min-h prevents CLS across slides) */}
            <div className="space-y-2.5 sm:space-y-3 max-w-xl drop-shadow-[0_1px_12px_rgba(30,22,20,0.5)]">
              <p className="font-serif text-xl sm:text-2xl text-[#FFFDF9] tracking-[0.02em]">
                A complete event solution
              </p>
              <div className="min-h-[3.5rem] sm:min-h-[3.25rem]">
                <AnimatePresence mode="wait">
                  <motion.p
                    key={`desc-${currentSlide.id}`}
                    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className="text-sm sm:text-base leading-relaxed text-[#FFFDF9]/95"
                  >
                    {currentSlide.subtitle}
                  </motion.p>
                </AnimatePresence>
              </div>
              <div className="pt-1 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigateTo('partner')}
                  className="group inline-flex items-center gap-2 px-4 py-2.5 border border-[#F3DF99]/65 bg-[#1E1614]/35 hover:bg-[#FFFDF9] hover:border-[#C59B27] text-[#F3DF99] hover:text-[#9E1B24] text-xs font-medium tracking-[0.06em] backdrop-blur-xs transition-all duration-300 cursor-pointer"
                >
                  <Handshake className="w-3.5 h-3.5" strokeWidth={1.7} />
                  <span>Become a Partner</span>
                  <ArrowRight
                    className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1"
                    strokeWidth={1.8}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Right-Aligned Slide Controls, Mute/Unmute & Progress Indicators */}
          <div className="lg:col-span-4 flex flex-row lg:flex-col items-center lg:items-end justify-between lg:justify-end gap-5">
            <div className="flex items-center gap-2.5">
              {activeSlideHasVideo && (
                <button
                  type="button"
                  onClick={() => setIsMuted((prev) => !prev)}
                  aria-label={isMuted ? 'Unmute hero film' : 'Mute hero film'}
                  title={isMuted ? 'Unmute film audio' : 'Mute film audio'}
                  className="h-11 px-3.5 flex items-center justify-center gap-2 border border-[#FFFDF9]/50 bg-[#FFFDF9]/18 backdrop-blur-md text-[#FFFDF9] hover:bg-[#FFFDF9]/90 hover:text-[#1E1614] hover:border-[#C59B27] transition-all duration-300 cursor-pointer text-xs"
                >
                  {isMuted ? (
                    <VolumeX className="w-4 h-4" strokeWidth={1.7} />
                  ) : (
                    <Volume2 className="w-4 h-4" strokeWidth={1.7} />
                  )}
                  <span className="hidden sm:inline">
                    {isMuted ? 'Muted' : 'Sound On'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous hero slide"
                className="w-11 h-11 flex items-center justify-center border border-[#FFFDF9]/50 bg-[#FFFDF9]/18 backdrop-blur-md text-[#FFFDF9] hover:bg-[#FFFDF9]/90 hover:text-[#1E1614] hover:border-[#C59B27] transition-all duration-300 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" strokeWidth={1.7} />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next hero slide"
                className="w-11 h-11 flex items-center justify-center border border-[#FFFDF9]/50 bg-[#FFFDF9]/18 backdrop-blur-md text-[#FFFDF9] hover:bg-[#FFFDF9]/90 hover:text-[#1E1614] hover:border-[#C59B27] transition-all duration-300 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" strokeWidth={1.7} />
              </button>
            </div>

            <div className="flex items-center gap-3">
              {slides.map((slide, idx) => {
                const isActive = idx === safeActiveIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => handleSelectSlide(idx)}
                    aria-label={`View slide ${slide.indexLabel}: ${slide.category}`}
                    className="group flex flex-col items-start gap-1.5 py-1 cursor-pointer focus-visible:outline-none"
                  >
                    <span
                      className={`text-xs tabular-nums transition-colors drop-shadow-[0_1px_4px_rgba(30,22,20,0.4)] ${
                        isActive
                          ? 'text-[#F3DF99] font-medium'
                          : 'text-[#FFFDF9]/75 group-hover:text-[#FFFDF9]'
                      }`}
                    >
                      {slide.indexLabel}
                    </span>
                    <span className="block w-12 sm:w-16 h-[2px] bg-[#FFFDF9]/35 overflow-hidden">
                      <span
                        className={`block h-full bg-[#F3DF99] transition-transform duration-500 origin-left ${
                          isActive ? 'scale-x-100' : 'scale-x-0'
                        }`}
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Floating Sunlit Warm Ivory Shortlist / Explorer Bar */}
      <div className="relative z-10 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 pb-8 lg:pb-10">
        <motion.form
          onSubmit={handleExplore}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          className="bg-[#FFFDF9]/95 backdrop-blur-md border border-[#C59B27]/35 shadow-[0_16px_44px_-18px_rgba(30,22,20,0.22)]"
        >
          <div className="px-5 py-3 border-b border-[#C59B27]/25 flex flex-wrap items-center justify-between gap-2 bg-[#FBF7F0]/70">
            <div className="flex items-center gap-2 text-xs text-[#9E1B24] font-medium tracking-[0.08em]">
              <Compass className="w-3.5 h-3.5 text-[#C59B27]" strokeWidth={1.6} />
              <span>Curated Shortlist Concierge</span>
            </div>
            <p className="text-xs text-[#5C4F47] tabular-nums">
              22 Heritage Destinations · {data.venues.length} Luxury Venues ·{' '}
              {data.vendors.length} Master Artisans (14 Categories)
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12">
            {/* Field 1: City & Region */}
            <div className="lg:col-span-2 p-4 relative group border-b lg:border-b-0 sm:border-r border-[#C59B27]/25">
              <label
                htmlFor="hero-location"
                className="block text-[11px] font-medium tracking-[0.06em] text-[#5C4F47] mb-1.5"
              >
                City &amp; Region
              </label>
              <div className="relative">
                <select
                  id="hero-location"
                  value={selectedLocation}
                  onChange={(e) => setSelectedLocation(e.target.value)}
                  className="w-full appearance-none bg-transparent text-sm font-medium text-[#1E1614] pr-6 py-1 focus:outline-none cursor-pointer truncate"
                >
                  <option value="" className="bg-[#FFFDF9] text-[#1E1614]">
                    All 22 Destinations
                  </option>
                  {LOCATIONS.map((loc) => (
                    <option
                      key={loc}
                      value={loc}
                      className="bg-[#FFFDF9] text-[#1E1614]"
                    >
                      {loc}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#C59B27] absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Field 2: Venue Category */}
            <div className="lg:col-span-2 p-4 relative border-b lg:border-b-0 lg:border-r border-[#C59B27]/25">
              <label
                htmlFor="hero-venue-category"
                className="block text-[11px] font-medium tracking-[0.06em] text-[#5C4F47] mb-1.5"
              >
                Venue Category
              </label>
              <div className="relative">
                <select
                  id="hero-venue-category"
                  value={selectedVenueCategory}
                  onChange={(e) => setSelectedVenueCategory(e.target.value)}
                  className="w-full appearance-none bg-transparent text-sm font-medium text-[#1E1614] pr-6 py-1 focus:outline-none cursor-pointer truncate"
                >
                  <option value="" className="bg-[#FFFDF9] text-[#1E1614]">
                    Any Venue Style
                  </option>
                  {VENUE_CATEGORIES.map((cat) => (
                    <option
                      key={cat}
                      value={cat}
                      className="bg-[#FFFDF9] text-[#1E1614]"
                    >
                      {cat}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#C59B27] absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Field 3: Vendor Category */}
            <div className="lg:col-span-2 p-4 relative border-b lg:border-b-0 sm:border-r border-[#C59B27]/25">
              <label
                htmlFor="hero-vendor-category"
                className="block text-[11px] font-medium tracking-[0.06em] text-[#5C4F47] mb-1.5"
              >
                Vendor Category
              </label>
              <div className="relative">
                <select
                  id="hero-vendor-category"
                  value={selectedVendorCategory}
                  onChange={(e) => setSelectedVendorCategory(e.target.value)}
                  className="w-full appearance-none bg-transparent text-sm font-medium text-[#1E1614] pr-6 py-1 focus:outline-none cursor-pointer truncate"
                >
                  <option value="" className="bg-[#FFFDF9] text-[#1E1614]">
                    Any Artisan
                  </option>
                  {VENDOR_CATEGORIES.map((cat) => (
                    <option
                      key={cat}
                      value={cat}
                      className="bg-[#FFFDF9] text-[#1E1614]"
                    >
                      {cat}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#C59B27] absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Field 4: Guest Count */}
            <div className="lg:col-span-2 p-4 relative border-b lg:border-b-0 lg:border-r border-[#C59B27]/25">
              <label
                htmlFor="hero-guest-count"
                className="block text-[11px] font-medium tracking-[0.06em] text-[#5C4F47] mb-1.5"
              >
                Guest Count
              </label>
              <div className="relative">
                <select
                  id="hero-guest-count"
                  value={selectedGuestCount}
                  onChange={(e) => setSelectedGuestCount(e.target.value)}
                  className="w-full appearance-none bg-transparent text-sm font-medium text-[#1E1614] pr-6 py-1 focus:outline-none cursor-pointer truncate tabular-nums"
                >
                  <option value="" className="bg-[#FFFDF9] text-[#1E1614]">
                    All Capacities
                  </option>
                  {GUEST_COUNT_OPTIONS.map((opt) => (
                    <option
                      key={opt}
                      value={opt}
                      className="bg-[#FFFDF9] text-[#1E1614]"
                    >
                      {opt} Guests
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#C59B27] absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Field 5: Celebration Theme */}
            <div className="lg:col-span-2 p-4 relative border-b sm:border-b-0 sm:border-r border-[#C59B27]/25">
              <label
                htmlFor="hero-theme"
                className="block text-[11px] font-medium tracking-[0.06em] text-[#5C4F47] mb-1.5"
              >
                Celebration Theme
              </label>
              <div className="relative">
                <select
                  id="hero-theme"
                  value={selectedTheme}
                  onChange={(e) => setSelectedTheme(e.target.value)}
                  className="w-full appearance-none bg-transparent text-sm font-medium text-[#1E1614] pr-6 py-1 focus:outline-none cursor-pointer truncate"
                >
                  <option value="" className="bg-[#FFFDF9] text-[#1E1614]">
                    All Aesthetics
                  </option>
                  {CELEBRATION_THEMES.map((theme) => (
                    <option
                      key={theme}
                      value={theme}
                      className="bg-[#FFFDF9] text-[#1E1614]"
                    >
                      {theme}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#C59B27] absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Submit: Magnetic Royal Crimson Explore Matches */}
            <div className="lg:col-span-2 p-3 flex items-stretch">
              <MagneticButton
                type="submit"
                wrapperClassName="w-full flex"
                className="group w-full min-h-[52px] px-5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-sm font-medium tracking-[0.03em] flex items-center justify-center gap-2.5 transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer whitespace-nowrap"
              >
                <span>Explore Matches</span>
                <ArrowRight
                  className="w-4 h-4 text-[#F3DF99] transition-transform duration-300 group-hover:translate-x-1"
                  strokeWidth={1.8}
                />
              </MagneticButton>
            </div>
          </div>
        </motion.form>
      </div>
    </section>
  );
}
