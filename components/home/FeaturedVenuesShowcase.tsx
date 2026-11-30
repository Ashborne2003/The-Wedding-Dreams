'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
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
  const trackRef = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef<{ x: number; scrollLeft: number } | null>(null);
  const draggedRef = useRef(false);

  const featuredVenues = useMemo(() => {
    const featured = data.venues.filter((v) => v.featured);
    const pool = featured.length >= 8 ? featured : data.venues;
    return pool.slice(0, 10);
  }, [data.venues]);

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

  const scrollTrack = (direction: -1 | 1) => {
    const track = trackRef.current;
    if (!track) return;

    track.scrollBy({
      left: direction * Math.round(track.clientWidth * 0.8),
      behavior: 'smooth',
    });
  };

  const handleTrackMouseDown = (event: React.MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (
      event.button !== 0 ||
      target.closest('button, a, input, select, textarea')
    ) {
      return;
    }

    dragStartRef.current = {
      x: event.clientX,
      scrollLeft: event.currentTarget.scrollLeft,
    };
    draggedRef.current = false;
    event.currentTarget.style.scrollBehavior = 'auto';
    event.preventDefault();
  };

  useEffect(() => {
    const handleMouseMove = (event: MouseEvent) => {
      const dragStart = dragStartRef.current;
      const track = trackRef.current;
      if (!dragStart || !track) return;

      const deltaX = event.clientX - dragStart.x;
      if (Math.abs(deltaX) > 4) draggedRef.current = true;
      if (draggedRef.current) {
        event.preventDefault();
        track.scrollLeft = dragStart.scrollLeft - deltaX;
      }
    };

    const handleMouseUp = () => {
      dragStartRef.current = null;
      if (trackRef.current) trackRef.current.style.scrollBehavior = '';
      if (draggedRef.current) {
        window.requestAnimationFrame(() => {
          draggedRef.current = false;
        });
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('blur', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('blur', handleMouseUp);
      dragStartRef.current = null;
    };
  }, []);

  const renderCard = (venue: Venue, idx: number) => {
    const isShortlisted = data.shortlistedVenueIds.includes(venue.id);

    return (
      <article
        key={venue.id}
        className="group shrink-0 w-[84vw] max-w-[360px] md:w-[370px] lg:w-[410px] snap-start bg-[#FFFDF9] border border-[#C59B27]/30 hover:border-[#9E1B24]/60 transition-colors duration-500 flex flex-col justify-between rounded-2xl"
      >
        <div>
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F3EBE0]">
            <SmartMediaSlider
              coverImage={venue.imageUrl}
              mediaGallery={venue.mediaGallery}
              title={venue.name}
              sizes="(max-width: 768px) 84vw, (max-width: 1200px) 370px, 410px"
              deferOffscreenVideos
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
              className={`absolute top-3.5 right-3.5 z-20 w-9 h-9 flex items-center justify-center border transition-colors cursor-pointer rounded-xl ${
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
            className="p-5 sm:p-6 space-y-2.5 text-left block w-full cursor-pointer focus-visible:outline-none rounded-xl"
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
            className="inline-flex items-center gap-1 text-xs font-medium text-[#9E1B24] hover:text-[#1E1614] transition-colors cursor-pointer whitespace-nowrap rounded-xl"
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
      aria-labelledby="featured-venues-heading"
      className="relative bg-[#FBF7F0] text-[#1E1614] border-t border-[#C59B27]/30 py-20 lg:py-28"
    >
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12">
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
              <button
                type="button"
                onClick={() => scrollTrack(-1)}
                aria-label="Scroll featured venues left"
                aria-controls="featured-venues-track"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#C59B27]/55 bg-[#FBF7F0] text-[#1E1614] transition-colors hover:border-[#9E1B24] hover:bg-[#F3EBE0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B27]"
              >
                <ChevronLeft className="h-4 w-4" strokeWidth={1.8} />
              </button>
              <button
                type="button"
                onClick={() => scrollTrack(1)}
                aria-label="Scroll featured venues right"
                aria-controls="featured-venues-track"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#C59B27]/55 bg-[#FBF7F0] text-[#1E1614] transition-colors hover:border-[#9E1B24] hover:bg-[#F3EBE0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B27]"
              >
                <ChevronRight className="h-4 w-4" strokeWidth={1.8} />
              </button>
              <MagneticButton
                type="button"
                onClick={() => navigateTo('venues')}
                className="group inline-flex items-center gap-2 px-5 py-3 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium tracking-[0.04em] transition-colors cursor-pointer whitespace-nowrap rounded-xl"
              >
                <span>View All Venues</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#F3DF99] transition-transform duration-300 group-hover:translate-x-1" />
              </MagneticButton>
            </div>
          </div>
        </div>

        {/* Native horizontal venue track */}
        <div
          ref={trackRef}
          id="featured-venues-track"
          tabIndex={0}
          role="region"
          aria-label="Featured venues gallery"
          onMouseDown={handleTrackMouseDown}
          onClickCapture={(event) => {
            if (draggedRef.current) {
              event.preventDefault();
              event.stopPropagation();
              draggedRef.current = false;
            }
          }}
          className="-mx-5 flex w-auto items-stretch gap-5 overflow-x-auto snap-x snap-mandatory scroll-smooth motion-reduce:scroll-auto px-5 pb-4 no-scrollbar will-change-transform cursor-grab active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C59B27] sm:-mx-8 sm:gap-7 sm:px-8 lg:-mx-12 lg:px-12"
        >
          {isFetchingVenues ? (
            <FeaturedVenueTrackSkeleton count={4} mobile={false} />
          ) : (
            featuredVenues.map((venue, idx) => renderCard(venue, idx))
          )}
        </div>
      </div>
      <style jsx>{`
        .no-scrollbar {
          scrollbar-width: none;
          -ms-overflow-style: none;
        }

        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
      `}</style>
    </section>
  );
}
