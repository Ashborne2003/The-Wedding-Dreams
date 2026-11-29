'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  Flower2,
  Heart,
  MapPin,
  Star,
  Users,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import { SmartMediaSlider } from '@/components/ui/SmartMediaSlider';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { FeaturedVenueTrackSkeleton } from '@/components/ui/LuxurySkeletons';
import { Venue } from '@/lib/twd-types';

export function FeaturedVenuesShowcase() {
  const {
    data,
    cloudStatus,
    navigateTo,
    applyShortlistAndNavigate,
    toggleVenueShortlist,
  } = useTWDData();
  const isFetchingVenues = cloudStatus.connectionState === 'syncing';
  const prefersReducedMotion = useReducedMotion();

  const sectionRef = useRef<HTMLElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);

  const featuredVenues = useMemo(() => {
    const featured = data.venues.filter((v) => v.featured);
    const pool = featured.length >= 8 ? featured : data.venues;
    return pool.slice(0, 10);
  }, [data.venues]);

  useEffect(() => {
    if (prefersReducedMotion) return;

    let rafId: number | null = null;

    const updateHorizontalPosition = () => {
      rafId = null;
      const section = sectionRef.current;
      const viewport = viewportRef.current;
      const track = trackRef.current;
      if (!section || !viewport || !track) return;

      // Only drive vertical-to-horizontal scroll on desktop (md+: >= 768px)
      if (window.innerWidth < 768) {
        track.style.transform = '';
        if (progressBarRef.current) {
          progressBarRef.current.style.transform = 'scaleX(0)';
        }
        return;
      }

      const rect = section.getBoundingClientRect();
      const scrollableDistance = section.offsetHeight - window.innerHeight;
      if (scrollableDistance <= 0) return;

      const rawProgress = -rect.top / scrollableDistance;
      const progress = Math.max(0, Math.min(1, rawProgress));

      const maxTranslate = Math.max(
        0,
        track.scrollWidth - viewport.clientWidth + 48
      );
      track.style.transform = `translate3d(${-progress * maxTranslate}px, 0, 0)`;

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${progress})`;
      }
    };

    const scheduleUpdate = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateHorizontalPosition);
    };

    updateHorizontalPosition();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, [prefersReducedMotion, featuredVenues.length]);

  const handleInspectVenue = (venue: Venue) => {
    applyShortlistAndNavigate(
      {
        location: venue.location,
        venueCategory: venue.category,
        vendorCategory: '',
        vendorSubCategory: '',
        guestCount: '',
        theme: '',
        searchQuery: venue.name,
        featuredOnly: false,
        shortlistedOnly: false,
      },
      'venues'
    );
  };

  const renderCard = (venue: Venue, idx: number, mobile: boolean) => {
    const isShortlisted = data.shortlistedVenueIds.includes(venue.id);

    return (
      <article
        key={`${mobile ? 'm' : 'd'}-${venue.id}`}
        className={`group shrink-0 bg-[#FFFDF9] border border-[#C59B27]/30 hover:border-[#9E1B24]/60 transition-colors duration-500 flex flex-col justify-between ${
          mobile
            ? 'w-[84vw] max-w-[360px] snap-start'
            : 'w-[370px] lg:w-[410px]'
        }`}
      >
        <div>
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F3EBE0]">
            <SmartMediaSlider
              coverImage={venue.imageUrl}
              mediaGallery={venue.mediaGallery}
              title={venue.name}
              sizes={mobile ? '84vw' : '410px'}
              onSurfaceClick={() => handleInspectVenue(venue)}
            />

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleVenueShortlist(venue.id);
              }}
              aria-label={
                isShortlisted
                  ? `Remove ${venue.name} from shortlist`
                  : `Save ${venue.name} to shortlist`
              }
              aria-pressed={isShortlisted}
              className={`absolute top-3.5 right-3.5 z-20 w-9 h-9 flex items-center justify-center border transition-colors cursor-pointer ${
                isShortlisted
                  ? 'bg-[#9E1B24] border-[#9E1B24] text-[#FFFDF9]'
                  : 'bg-[#FFFDF9]/90 border-[#C59B27]/45 text-[#1E1614] hover:border-[#9E1B24] hover:text-[#9E1B24]'
              }`}
            >
              <Heart
                className={`w-4 h-4 ${isShortlisted ? 'fill-current' : ''}`}
                strokeWidth={1.7}
              />
            </button>

            <div className="pointer-events-none absolute bottom-3.5 left-4 right-4 z-10 flex items-center justify-between text-xs text-[#FFFDF9]">
              <span className="text-[#F3DF99] truncate pr-2">
                {venue.category}
              </span>
              <span className="tabular-nums text-[#FFFDF9]/85 shrink-0">
                {String(idx + 1).padStart(2, '0')} /{' '}
                {String(featuredVenues.length).padStart(2, '0')}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleInspectVenue(venue)}
            className="p-5 sm:p-6 space-y-2.5 text-left block w-full cursor-pointer focus-visible:outline-none"
          >
            <div className="flex items-center justify-between gap-2 text-xs text-[#5C4F47]">
              <span className="inline-flex items-center gap-1 truncate">
                <MapPin className="w-3.5 h-3.5 text-[#9E1B24] shrink-0" />
                <span className="truncate">{venue.location}</span>
              </span>
              <span className="inline-flex items-center gap-1 tabular-nums text-[#1E1614] font-medium shrink-0">
                <Star className="w-3.5 h-3.5 text-[#C59B27] fill-[#C59B27]" />
                {venue.rating.toFixed(1)}
              </span>
            </div>

            <h3 className="font-serif text-2xl font-medium text-[#1E1614] group-hover:text-[#9E1B24] transition-colors leading-snug line-clamp-1">
              {venue.name}
            </h3>

            <p className="text-xs sm:text-sm text-[#5C4F47] leading-relaxed line-clamp-2">
              {venue.description}
            </p>
          </button>
        </div>

        <div className="px-5 sm:px-6 py-4 border-t border-[#C59B27]/25 flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <p className="text-[11px] text-[#5C4F47] flex items-center gap-1.5 tabular-nums">
              <Users className="w-3 h-3 text-[#C59B27]" />
              {venue.guestCapacity}
            </p>
            <p className="font-serif text-xl text-[#1E1614] tabular-nums">
              ₹{venue.startingPrice} Lakhs{' '}
              <span className="font-sans text-[11px] text-[#5C4F47]">
                onwards
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => handleInspectVenue(venue)}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#9E1B24] hover:text-[#1E1614] transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Inspect</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </article>
    );
  };

  return (
    <section
      ref={sectionRef}
      aria-labelledby="featured-venues-heading"
      className={`relative bg-[#FBF7F0] text-[#1E1614] border-t border-[#C59B27]/30 ${
        prefersReducedMotion ? 'py-20 lg:py-28' : 'py-20 md:py-0 md:h-[260vh]'
      }`}
    >
      <div
        className={
          prefersReducedMotion
            ? 'max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12'
            : 'md:sticky md:top-0 md:h-screen md:overflow-hidden flex flex-col justify-center'
        }
      >
        {/* Header Bar */}
        <div className="w-full max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 mb-8 md:mb-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="flex items-center gap-2 text-xs tracking-[0.16em] text-[#9E1B24] font-medium">
                <Flower2
                  className="w-3.5 h-3.5 text-[#D97B86]"
                  strokeWidth={1.6}
                />
                <span>
                  Featured Venues &amp; Curated Spaces · {data.venues.length}{' '}
                  Properties
                </span>
              </div>
              <h2
                id="featured-venues-heading"
                className="font-serif text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.08] font-normal text-[#1E1614]"
              >
                Palaces, Estates &amp;{' '}
                <span className="italic text-[#9E1B24]">Sunlit Courtyards</span>
              </h2>
            </div>

            <div className="flex items-center gap-4">
              <p className="hidden xl:block text-xs text-[#5C4F47] max-w-xs leading-relaxed">
                Scroll gently to glide through our signature Indian destination
                palaces, heritage farmhouses, and luxury ballrooms.
              </p>
              <MagneticButton
                type="button"
                onClick={() => navigateTo('venues')}
                className="group inline-flex items-center gap-2 px-5 py-3 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium tracking-[0.04em] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>View All Venues</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#F3DF99] transition-transform duration-300 group-hover:translate-x-1" />
              </MagneticButton>
            </div>
          </div>
        </div>

        {/* Desktop Scroll-Driven Horizontal Track (md+) */}
        {!prefersReducedMotion && (
          <div
            ref={viewportRef}
            className="hidden md:block w-full overflow-hidden"
          >
            <div
              ref={trackRef}
              className="flex items-stretch gap-7 pl-8 lg:pl-[max(3rem,calc((100vw-1440px)/2+3rem))] pr-16 will-change-transform"
            >
              {isFetchingVenues ? (
                <FeaturedVenueTrackSkeleton count={4} mobile={false} />
              ) : (
                featuredVenues.map((venue, idx) => renderCard(venue, idx, false))
              )}
            </div>
          </div>
        )}

        {/* Mobile (< 768px) or Reduced-Motion Native Touch Carousel */}
        <div
          className={
            prefersReducedMotion
              ? 'flex items-stretch gap-6 overflow-x-auto snap-x snap-mandatory pb-4'
              : 'md:hidden flex items-stretch gap-5 overflow-x-auto snap-x snap-mandatory px-5 sm:px-8 pb-4'
          }
        >
          {isFetchingVenues ? (
            <FeaturedVenueTrackSkeleton count={3} mobile={true} />
          ) : (
            featuredVenues.map((venue, idx) => renderCard(venue, idx, true))
          )}
        </div>

        {/* Bottom Antique Gold Horizontal Scroll Progress Bar (Desktop) */}
        {!prefersReducedMotion && (
          <div className="hidden md:block w-full max-w-[1440px] mx-auto px-8 lg:px-12 mt-9">
            <div className="flex items-center justify-between gap-6">
              <span className="text-[11px] tracking-[0.14em] text-[#5C4F47] uppercase shrink-0">
                Curated Venue Panorama
              </span>
              <div className="flex-1 h-[2px] bg-[#C59B27]/25 overflow-hidden relative">
                <div
                  ref={progressBarRef}
                  style={{ transform: 'scaleX(0)' }}
                  className="absolute inset-0 bg-[#C59B27] origin-left will-change-transform"
                />
              </div>
              <span className="text-xs text-[#5C4F47] tabular-nums shrink-0">
                {featuredVenues.length} Signature Spaces
              </span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
