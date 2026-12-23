'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { isReducedMotionPreferred } from '@/lib/gsap-animations';
import {
  ArrowRight,
  Compass,
  Handshake,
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
import { optimizeLocalHeroPoster } from '@/lib/utils';
import { useMediaUrl } from '@/hooks/useMediaUrl';
import { useResponsiveVideoSrc } from '@/hooks/useResponsiveVideoSrc';
import { LuxuryImage } from '@/components/ui/LuxuryImage';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { CustomSelect } from '@/components/ui/CustomSelect';
import { FadeContent } from '@/components/FadeContent';

type HeroSlideWithSnakeCase = HeroSlideItem & {
  video_url?: string;
  mobile_video_url?: string;
  poster_url?: string;
};

function getHeroSlideVideoUrl(slide: HeroSlideItem | undefined): string {
  if (!slide) return '';
  const extended = slide as HeroSlideWithSnakeCase;
  return (extended.videoUrl || extended.video_url || '').trim();
}

function getHeroSlideMobileVideoUrl(slide: HeroSlideItem | undefined): string {
  if (!slide) return '';
  const extended = slide as HeroSlideWithSnakeCase;
  return (extended.mobileVideoUrl || extended.mobile_video_url || '').trim();
}

function getHeroSlidePosterUrl(slide: HeroSlideItem | undefined): string {
  if (!slide) return '';
  const extended = slide as HeroSlideWithSnakeCase;
  return (extended.posterUrl || extended.poster_url || '').trim();
}

const MAX_HERO_VIDEO_SECONDS = 30;
const FALLBACK_IMAGE_SLIDE_MS = 6000;

type HeroCtaAction =
  | { label: string; type: 'inquire' }
  | { label: string; type: 'venues' }
  | { label: string; type: 'scroll'; targetId: string };

interface HeroSlideCopyItem {
  eyebrow: string;
  heading: string;
  subtitle: string;
  primaryCta: HeroCtaAction;
  secondaryCta: HeroCtaAction;
}

const HERO_SLIDE_COPY: readonly HeroSlideCopyItem[] = [
  {
    eyebrow: 'THE WEDDING DREAMS® · DELHI NCR & DESTINATIONS',
    heading: 'Crafted in Light, Florals & Heritage',
    subtitle:
      'Over four decades of trust, transformed into modern luxury scenography—from intimate estate evenings to grand destination pheras.',
    primaryCta: { label: 'Start Your Journey', type: 'inquire' },
    secondaryCta: {
      label: 'View Our Portfolio',
      type: 'scroll',
      targetId: 'portfolio-scenography',
    },
  },
  {
    eyebrow: 'DESTINATION & POOLSIDE SCENOGRAPHY',
    heading: 'Sunlit Mandaps to Starlit Reflections',
    subtitle:
      'Pastel florals, suspended crystal artistry, and bespoke waterside venues—designed to transform effortlessly from golden hour to midnight.',
    primaryCta: { label: 'Explore Curated Venues', type: 'venues' },
    secondaryCta: {
      label: 'Calculate Your Budget',
      type: 'scroll',
      targetId: 'budget-calculator',
    },
  },
  {
    eyebrow: 'ROYAL SANGEET & COCKTAIL SOIRÉES',
    heading: 'Velvet Nights & Candlelit Grandeur',
    subtitle:
      'Crystal chandeliers, Moroccan brass lanterns, and immersive evening atmospheres—choreographed for unforgettable celebrations.',
    primaryCta: { label: 'Book a Private Consultation', type: 'inquire' },
    secondaryCta: {
      label: 'Take the Wedding Quiz',
      type: 'scroll',
      targetId: 'celebration-quiz',
    },
  },
];

/**
 * Strict Video-First Active Hero Slide Layer (30s Max Cap + Natural End Advance):
 * - Renders the `<video>` element directly with `autoPlay muted playsInline preload="auto"` (no `loop`).
 * - Passes `poster` strictly as the native `<video poster={...}>` attribute for loading.
 * - Resets `video.currentTime = 0` and triggers `.play().catch(() => {})` on activation.
 * - Advances smoothly on `onEnded` (for videos < 30s) or the moment `currentTime >= 30` via `onTimeUpdate`.
 */
function ActiveHeroVideoLayer({
  desktopSrc,
  mobileSrc,
  posterUrl,
  slideId,
  slideEpoch,
  isMuted,
  onAdvanceNext,
}: {
  desktopSrc: string;
  mobileSrc?: string;
  posterUrl: string;
  slideId: string;
  slideEpoch: number;
  isMuted: boolean;
  onAdvanceNext: () => void;
}) {
  const { effectiveSrc: effectiveVideoUrl } = useResponsiveVideoSrc({
    desktopSrc,
    mobileSrc,
    quality: 'best',
  });
  const { resolvedUrl: resolvedPoster } = useMediaUrl(posterUrl);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hasAdvancedRef = useRef(false);
  const isMutedRef = useRef(isMuted);

  const effectivePosterUrl = optimizeLocalHeroPoster(
    resolvedPoster || posterUrl || '/images/hero-destination-palace.jpg'
  );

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
        poster={effectivePosterUrl || undefined}
        suppressHydrationWarning
        autoPlay
        muted={isMuted}
        playsInline
        preload="metadata"
        aria-hidden="true"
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
        className="w-full h-full object-cover object-center brightness-[1.06]"
      >
        <track kind="captions" />
      </video>
    </div>
  );
}

export function HeroCarousel() {
  const {
    data,
    venueCategories,
    vendorCategories,
    applyShortlistAndNavigate,
    navigateTo,
    startInquiry,
  } = useTWDData();
  const prefersReducedMotion = useReducedMotion();
  const heroSectionRef = useRef<HTMLElement>(null);
  const heroContentRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (isReducedMotionPreferred()) return;

      const section = heroSectionRef.current;
      const targets = section?.querySelectorAll('[data-hero-reveal]');

      if (document.documentElement.dataset.twdPreloading === 'true') {
        if (targets && targets.length > 0) {
          gsap.set(targets, { y: 28, opacity: 0 });
        }
      }

      const handleHeroStagger = () => {
        if (targets && targets.length > 0) {
          gsap.fromTo(
            targets,
            { y: 28, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.8,
              delay: 0.06,
              stagger: 0.08,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            }
          );
        }
      };

      window.addEventListener('twd:hero-stagger', handleHeroStagger);
      return () => {
        window.removeEventListener('twd:hero-stagger', handleHeroStagger);
      };
    },
    { scope: heroSectionRef }
  );
  const slides = data.siteContent.heroSlides;
  const [activeSlide, setActiveSlide] = useState(0);
  const [slideEpoch, setSlideEpoch] = useState(0);
  const isMuted = true;

  // Interactive Shortlist Bar State
  const [selectedLocation, setSelectedLocation] = useState('');
  const [selectedVenueCategory, setSelectedVenueCategory] = useState('');
  const [selectedVendorCategory, setSelectedVendorCategory] = useState('');
  const [selectedGuestCount, setSelectedGuestCount] = useState('');
  const [selectedTheme, setSelectedTheme] = useState('');

  const slideCount = Math.max(1, slides.length);
  const safeActiveIndex = activeSlide % slideCount;
  const currentSlide = slides[safeActiveIndex] || slides[0];
  const currentSlideCopy = HERO_SLIDE_COPY[safeActiveIndex] || HERO_SLIDE_COPY[0];
  const currentSlideVideoUrl = getHeroSlideVideoUrl(currentSlide);
  const currentSlideMobileVideoUrl = getHeroSlideMobileVideoUrl(currentSlide);
  const currentSlidePosterUrl = getHeroSlidePosterUrl(currentSlide);
  const activeSlideHasVideo = Boolean(currentSlideVideoUrl || currentSlideMobileVideoUrl);

  const handleAdvanceNext = useCallback(() => {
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

  const handleCtaAction = useCallback(
    (action: HeroCtaAction) => {
      if (action.type === 'inquire') {
        startInquiry();
        return;
      }
      if (action.type === 'venues') {
        navigateTo('venues');
        return;
      }
      const el = document.getElementById(action.targetId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [startInquiry, navigateTo]
  );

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
      ref={heroSectionRef}
      aria-label="The Wedding Dreams® Hero Showcase"
      className="relative md:min-h-screen w-full flex flex-col justify-between bg-[#FBF7F0] md:bg-[#F3EBE0] overflow-hidden"
    >
      {/* Full-Bleed Multi-Slide Video-First Hero Layer (balanced 68vh mobile / full-screen desktop) */}
      <div className="absolute top-0 inset-x-0 h-[68vh] min-h-[480px] sm:h-[75vh] md:inset-0 md:h-full z-0">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${currentSlide.id}-${slideCount === 1 ? slideEpoch : 'active'}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0"
          >
            {activeSlideHasVideo ? (
              /* Strict Video-First: Always render <video> directly with native poster attribute (no loop, 30s max cap) */
              <ActiveHeroVideoLayer
                key={`${currentSlide.id}-${slideEpoch}-${currentSlideVideoUrl}-${currentSlideMobileVideoUrl}`}
                slideId={currentSlide.id}
                slideEpoch={slideEpoch}
                desktopSrc={currentSlideVideoUrl}
                mobileSrc={currentSlideMobileVideoUrl || undefined}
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
                  priority={safeActiveIndex === 0}
                  loading={safeActiveIndex === 0 ? 'eager' : 'lazy'}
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
      <div className="relative z-10 min-h-[68vh] sm:min-h-[75vh] md:min-h-0 flex-1 flex flex-col justify-end md:justify-center max-w-[1440px] w-full mx-auto px-5 sm:px-8 lg:px-12 pt-24 sm:pt-28 md:pt-32 pb-6 sm:pb-8 md:pb-10">
        <div
          ref={heroContentRef}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end"
        >
          <FadeContent
            effect="mist"
            trigger="mount"
            duration={1.8}
            ease="power2.out"
            stagger={0.1}
            once={true}
            className="lg:col-span-8 space-y-5 sm:space-y-6"
          >
            {/* Persistent Signature Tagline pinned across ALL Hero slides */}
            <div className="inline-flex items-center gap-2.5 sm:gap-3 text-[11px] sm:text-xs md:text-sm tracking-[0.26em] uppercase font-medium drop-shadow-[0_2px_10px_rgba(30,22,20,0.65)]">
              <span
                aria-hidden="true"
                className="w-6 sm:w-9 h-[1px] bg-gradient-to-r from-transparent to-[#C59B27]"
              />
              <span className="twd-tagline-shimmer">Dream</span>
              <span
                aria-hidden="true"
                className="text-[#C59B27] font-bold text-sm sm:text-base leading-none"
              >
                •
              </span>
              <span className="twd-tagline-shimmer">Plan</span>
              <span
                aria-hidden="true"
                className="text-[#C59B27] font-bold text-sm sm:text-base leading-none"
              >
                •
              </span>
              <span className="twd-tagline-shimmer">Celebrate</span>
              <span
                aria-hidden="true"
                className="w-6 sm:w-9 h-[1px] bg-gradient-to-r from-[#C59B27] to-transparent"
              />
            </div>

            {/* Primary Editorial Headline (immediately visible at opacity: 1 for 0ms LCP paint) */}
            <h1 className="font-serif text-[clamp(2.65rem,5.8vw,5.25rem)] leading-[1.03] font-normal text-[#FFFDF9] tracking-[-0.015em] text-balance max-w-3xl drop-shadow-[0_2px_20px_rgba(30,22,20,0.55)]">
              {currentSlide.category?.trim() || currentSlideCopy.heading}
            </h1>

            {/* Slide Copy + Compact Location Glass Badge (fixed min-h prevents CLS across slides) */}
            <div className="space-y-3 sm:space-y-3.5 max-w-xl drop-shadow-[0_1px_12px_rgba(30,22,20,0.5)]">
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
                    {currentSlide.subtitle?.trim() || currentSlideCopy.subtitle}
                  </motion.p>
                </AnimatePresence>
              </div>

              {/* Slide Location Eyebrow moved cleanly below headline/subtitle */}
              <div className="min-h-[1.85rem]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`kicker-${currentSlide.id}`}
                    initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className="inline-flex items-center px-3 py-1 rounded-full bg-[#1E1614]/45 backdrop-blur-sm border border-[#C59B27]/45 text-[10px] sm:text-[11px] tracking-[0.16em] text-[#F3DF99] font-medium uppercase"
                  >
                    <span>
                      {currentSlide.locationNote?.trim() || currentSlideCopy.eyebrow}
                    </span>
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="pt-1 flex flex-wrap items-center gap-3">
                <MagneticButton
                  type="button"
                  onClick={() => handleCtaAction(currentSlideCopy.primaryCta)}
                  className="group inline-flex items-center gap-2 px-4 py-2.5 border border-[#C59B27]/70 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium tracking-[0.06em] transition-all duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F3DF99] rounded-xl"
                >
                  <span>{currentSlideCopy.primaryCta.label}</span>
                  <ArrowRight
                    className="w-3.5 h-3.5 text-[#F3DF99] transition-transform duration-300 group-hover:translate-x-1"
                    strokeWidth={1.8}
                  />
                </MagneticButton>
                <button
                  type="button"
                  onClick={() => handleCtaAction(currentSlideCopy.secondaryCta)}
                  className="group inline-flex items-center gap-2 px-4 py-2.5 border border-[#F3DF99]/65 bg-[#1E1614]/35 hover:bg-[#FFFDF9] hover:border-[#C59B27] text-[#F3DF99] hover:text-[#9E1B24] text-xs font-medium tracking-[0.06em] backdrop-blur-xs transition-all duration-300 cursor-pointer rounded-xl"
                >
                  <Compass className="w-3.5 h-3.5" strokeWidth={1.7} />
                  <span>{currentSlideCopy.secondaryCta.label}</span>
                  <ArrowRight
                    className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1"
                    strokeWidth={1.8}
                  />
                </button>
              </div>
            </div>
          </FadeContent>

          {/* Right-Aligned Slide Progress Indicators */}
          <div className="lg:col-span-4 flex flex-row lg:flex-col items-center lg:items-end justify-between lg:justify-end gap-5">
            <div className="ml-auto flex items-center gap-3 lg:ml-0">
              {slides.map((slide, idx) => {
                const isActive = idx === safeActiveIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => handleSelectSlide(idx)}
                    aria-label={`View slide ${slide.indexLabel}: ${slide.category}`}
                    className="group flex flex-col items-start gap-1.5 py-1 cursor-pointer focus-visible:outline-none rounded-xl"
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
      <div
        data-hero-reveal
        className="relative z-10 w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 pt-4 md:pt-0 pb-8 lg:pb-10"
      >
        <form
          onSubmit={handleExplore}
          className="bg-[#FFFDF9]/95 backdrop-blur-md border border-[#C59B27]/35 shadow-[0_16px_44px_-18px_rgba(30,22,20,0.22)] rounded-2xl overflow-hidden"
        >
          <div className="px-5 py-3 border-b border-[#C59B27]/25 flex flex-wrap items-center justify-between gap-2 bg-[#FBF7F0]/70 rounded-2xl">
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
                <CustomSelect
                  id="hero-location"
                  value={selectedLocation}
                  onValueChange={setSelectedLocation}
                  className="h-11"
                >
                  <option value="">All 22 Destinations</option>
                  {LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>{loc}</option>
                  ))}
                </CustomSelect>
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
                <CustomSelect
                  id="hero-venue-category"
                  value={selectedVenueCategory}
                  onValueChange={setSelectedVenueCategory}
                  className="h-11"
                >
                  <option value="">Any Venue Style</option>
                  {venueCategories.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </CustomSelect>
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
                <CustomSelect
                  id="hero-vendor-category"
                  value={selectedVendorCategory}
                  onValueChange={setSelectedVendorCategory}
                  className="h-11"
                >
                  <option value="">Any Artisan</option>
                  {vendorCategories.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </CustomSelect>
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
                <CustomSelect
                  id="hero-guest-count"
                  value={selectedGuestCount}
                  onValueChange={setSelectedGuestCount}
                  className="h-11 tabular-nums"
                >
                  <option value="">All Capacities</option>
                  {GUEST_COUNT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>{opt} Guests</option>
                  ))}
                </CustomSelect>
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
                <CustomSelect
                  id="hero-theme"
                  value={selectedTheme}
                  onValueChange={setSelectedTheme}
                  className="h-11"
                >
                  <option value="">All Aesthetics</option>
                  {CELEBRATION_THEMES.map((theme) => (
                    <option key={theme} value={theme}>{theme}</option>
                  ))}
                </CustomSelect>
              </div>
            </div>

            {/* Submit: Magnetic Royal Crimson Explore Matches */}
            <div className="lg:col-span-2 p-3 flex items-stretch">
              <MagneticButton
                type="submit"
                wrapperClassName="w-full flex"
                className="group w-full min-h-[52px] px-5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-sm font-medium tracking-[0.03em] flex items-center justify-center gap-2.5 transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer whitespace-nowrap rounded-xl"
              >
                <span>Explore Matches</span>
                <ArrowRight
                  className="w-4 h-4 text-[#F3DF99] transition-transform duration-300 group-hover:translate-x-1"
                  strokeWidth={1.8}
                />
              </MagneticButton>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
