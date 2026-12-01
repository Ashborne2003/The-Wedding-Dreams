'use client';

import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Flower2,
  MapPin,
  Pause,
  Play,
  Star,
  X,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import { ClientTestimonial } from '@/lib/twd-types';
import { LuxuryImage } from '@/components/ui/LuxuryImage';

export function ClientTestimonialsMarquee() {
  const { data, startInquiry } = useTWDData();
  const prefersReducedMotion = useReducedMotion();
  const [isPaused, setIsPaused] = useState(false);
  const [spotlightId, setSpotlightId] = useState<string | null>(null);

  const testimonials = data.testimonials;

  const spotlightIndex = useMemo(
    () => testimonials.findIndex((t) => t.id === spotlightId),
    [testimonials, spotlightId]
  );
  const spotlightItem: ClientTestimonial | null =
    spotlightIndex >= 0 ? testimonials[spotlightIndex] : null;

  if (testimonials.length === 0) return null;

  // Duplicate list for seamless 0 -> -50% infinite glide
  const marqueeItems = prefersReducedMotion
    ? testimonials
    : [...testimonials, ...testimonials];

  const handleStepSpotlight = (delta: -1 | 1) => {
    if (testimonials.length === 0 || spotlightIndex < 0) return;
    const nextIdx =
      (spotlightIndex + delta + testimonials.length) % testimonials.length;
    setSpotlightId(testimonials[nextIdx].id);
  };

  return (
    <section
      aria-labelledby="testimonials-heading"
      className="relative bg-[#F3EBE0] text-[#1E1614] border-t border-[#C59B27]/35 py-24 lg:py-32 overflow-hidden"
    >
      {/* Masthead */}
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 pb-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#C59B27]/30">
          <div className="space-y-3 max-w-2xl">
            <div className="flex items-center gap-2 text-xs tracking-[0.18em] text-[#9A7412] font-semibold uppercase">
              <Flower2 className="w-3.5 h-3.5 text-[#C59B27]" strokeWidth={1.6} />
              <span>Words from Our Families</span>
            </div>
            <h2
              id="testimonials-heading"
              className="font-serif text-[clamp(2.35rem,4vw,3.65rem)] leading-[1.08] font-normal text-[#1E1614] text-balance"
            >
              Cherished Stories &amp;{' '}
              <span className="italic text-[#9E1B24]">Celebrated Bonds</span>
            </h2>
          </div>

          {/* Subtle Motion Control & Count Metadata */}
          <div className="flex flex-wrap items-center gap-4">
            <span className="text-xs text-[#5C4F47] tabular-nums">
              {testimonials.length} Verified Family Reviews · Click any card to
              read full story
            </span>
            {!prefersReducedMotion && (
              <button
                type="button"
                onClick={() => setIsPaused((prev) => !prev)}
                aria-pressed={isPaused}
                className="min-h-[40px] px-4 py-2 bg-[#FFFDF9] border border-[#C59B27]/45 hover:border-[#9E1B24] text-xs font-medium text-[#1E1614] hover:text-[#9E1B24] inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap rounded-xl"
              >
                {isPaused ? (
                  <>
                    <Play className="w-3.5 h-3.5 text-[#9E1B24]" />
                    <span>Resume Glide</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5 text-[#C59B27]" />
                    <span>Pause Glide</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Editorial Motion Marquee (Staggered Vertical Rhythm + Smooth Hover Pause) */}
      <div className="relative w-full">
        {/* Soft Sunlit Champagne Edge Masks on Desktop */}
        {!prefersReducedMotion && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none hidden md:block absolute inset-y-0 left-0 w-24 lg:w-36 z-10 bg-gradient-to-r from-[#F3EBE0] to-transparent"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none hidden md:block absolute inset-y-0 right-0 w-24 lg:w-36 z-10 bg-gradient-to-l from-[#F3EBE0] to-transparent"
            />
          </>
        )}

        <div
          className={
            prefersReducedMotion
              ? 'max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 overflow-x-auto pb-8'
              : 'overflow-hidden py-4 pb-12'
          }
        >
          <div
            className={
              prefersReducedMotion
                ? 'flex items-stretch gap-6 w-max'
                : `twd-marquee-track gap-6 lg:gap-7 ${
                    isPaused || Boolean(spotlightItem) ? 'is-paused' : ''
                  }`
            }
          >
            {marqueeItems.map((item, idx) => {
              const isStaggeredDown = idx % 2 === 1;
              return (
                <button
                  key={`${item.id}-${idx}`}
                  type="button"
                  onClick={() => setSpotlightId(item.id)}
                  className={`group text-left w-[310px] sm:w-[390px] lg:w-[420px] shrink-0 bg-[#FFFDF9] border border-[#C59B27]/40 hover:border-[#9E1B24]/65 transition-all duration-400 p-7 sm:p-8 flex flex-col justify-between cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C59B27] rounded-xl ${
                    isStaggeredDown ? 'md:translate-y-7' : 'md:-translate-y-1'
                  }`}
                >
                  <div className="space-y-5">
                    {/* Top Row: Large Translucent Quotation Mark + 5 Antique Gold Stars */}
                    <div className="flex items-start justify-between gap-4">
                      <span
                        aria-hidden="true"
                        className="font-serif text-7xl leading-[0.65] text-[#C59B27]/28 select-none pt-2"
                      >
                        “
                      </span>
                      <div
                        className="flex items-center gap-0.5 pt-1"
                        aria-label={`${item.rating} out of 5 stars`}
                      >
                        {Array.from({ length: 5 }).map((_, starIdx) => (
                          <Star
                            key={starIdx}
                            className={`w-3.5 h-3.5 ${
                              starIdx < item.rating
                                ? 'text-[#C59B27] fill-[#C59B27]'
                                : 'text-[#C59B27]/30'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Heartfelt Editorial Quote */}
                    <blockquote className="font-serif text-[19px] sm:text-[21px] text-[#1E1614] leading-[1.48] line-clamp-4">
                      {item.quote}
                    </blockquote>
                  </div>

                  {/* Bottom Attribution Bar */}
                  <div className="pt-6 mt-6 border-t border-[#C59B27]/25 flex items-center gap-3.5">
                    <div className="relative w-12 h-12 shrink-0 overflow-hidden border border-[#C59B27]/50 bg-[#F3EBE0]">
                      <LuxuryImage
                        src={item.photoUrl}
                        alt={item.coupleName}
                        sizes="48px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-serif text-xl font-medium text-[#1E1614] group-hover:text-[#9E1B24] transition-colors truncate">
                        {item.coupleName}
                      </p>
                      <p className="text-[11px] text-[#5C4F47] truncate mt-0.5">
                        {item.weddingLocation} · {item.weddingType}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Spotlight Full Story Modal */}
      <AnimatePresence>
        {spotlightItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSpotlightId(null)}
            data-lenis-prevent
            className="fixed inset-0 z-[70] bg-[#1E1614]/55 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 overflow-y-auto overscroll-contain"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={`Testimonial from ${spotlightItem.coupleName}`}
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-4xl bg-[#FBF7F0] text-[#1E1614] border border-[#C59B27]/55 overflow-hidden my-auto"
            >
              <button
                type="button"
                onClick={() => setSpotlightId(null)}
                aria-label="Close family story spotlight"
                className="absolute top-4 right-4 z-20 w-10 h-10 flex items-center justify-center bg-[#FFFDF9]/92 border border-[#C59B27]/45 text-[#1E1614] hover:border-[#9E1B24] hover:text-[#9E1B24] transition-colors cursor-pointer rounded-xl"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="grid grid-cols-1 md:grid-cols-12">
                {/* Left 4:3 Portrait / Celebration Photograph */}
                <div className="md:col-span-5 relative aspect-[4/3] md:aspect-auto md:min-h-[420px] bg-[#E9DFD1]">
                  <LuxuryImage
                    src={spotlightItem.photoUrl}
                    alt={spotlightItem.coupleName}
                    sizes="(max-width: 768px) 100vw, 42vw"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1E1614]/50 via-transparent to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 text-[#FFFDF9] flex items-center gap-1.5 text-xs">
                    <MapPin className="w-3.5 h-3.5 text-[#F3DF99] shrink-0" />
                    <span className="truncate">
                      {spotlightItem.weddingLocation}
                    </span>
                  </div>
                </div>

                {/* Right Editorial Story */}
                <div className="md:col-span-7 p-7 sm:p-10 flex flex-col justify-between gap-6">
                  <div className="space-y-4 pr-8">
                    <div className="flex items-center gap-1">
                      {Array.from({ length: 5 }).map((_, starIdx) => (
                        <Star
                          key={starIdx}
                          className={`w-4 h-4 ${
                            starIdx < spotlightItem.rating
                              ? 'text-[#C59B27] fill-[#C59B27]'
                              : 'text-[#C59B27]/30'
                          }`}
                        />
                      ))}
                    </div>

                    <p className="text-xs tracking-[0.14em] uppercase text-[#9E1B24] font-medium">
                      {spotlightItem.weddingType}
                    </p>

                    <h3 className="font-serif text-3xl sm:text-4xl text-[#1E1614] leading-tight">
                      {spotlightItem.coupleName}
                    </h3>

                    <blockquote className="font-serif text-xl sm:text-2xl text-[#1E1614] leading-relaxed pt-2">
                      “{spotlightItem.quote}”
                    </blockquote>
                  </div>

                  <div className="pt-5 border-t border-[#C59B27]/30 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleStepSpotlight(-1)}
                        aria-label="Previous family testimonial"
                        className="w-10 h-10 flex items-center justify-center border border-[#C59B27]/45 bg-[#FFFDF9] hover:border-[#9E1B24] text-[#1E1614] transition-colors cursor-pointer rounded-xl"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStepSpotlight(1)}
                        aria-label="Next family testimonial"
                        className="w-10 h-10 flex items-center justify-center border border-[#C59B27]/45 bg-[#FFFDF9] hover:border-[#9E1B24] text-[#1E1614] transition-colors cursor-pointer rounded-xl"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const loc = spotlightItem.weddingLocation;
                        const type = spotlightItem.weddingType;
                        setSpotlightId(null);
                        startInquiry({
                          location: loc,
                          interestedIn: `Inspired by ${spotlightItem.coupleName} (${type})`,
                        });
                      }}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium tracking-wide transition-colors cursor-pointer rounded-xl"
                    >
                      <span>Plan a Celebration Like This</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#F3DF99]" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
